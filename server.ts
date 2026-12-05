import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;
      const status = err?.status || err?.code;
      const message = String(err?.message || '');
      const isRetryable =
        status === 429 ||
        status === 500 ||
        status === 503 ||
        message.includes('429') ||
        message.includes('RESOURCE_EXHAUSTED') ||
        message.includes('UNAVAILABLE') ||
        message.includes('fetch failed');

      if (!isRetryable || attempt === maxRetries) {
        throw err;
      }
      const delayMs = Math.min(1000 * Math.pow(2, attempt) + Math.random() * 400, 8000);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

function handleApiError(res: Response, err: any) {
  const msg = String(err?.message || 'Unexpected Gemini API error');
  if (msg === 'GEMINI_API_KEY_MISSING') {
    return res.status(503).json({
      error:
        'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets and retry.',
      code: 'GEMINI_API_KEY_MISSING',
    });
  }
  if (msg.includes('API_KEY_INVALID') || err?.status === 400) {
    return res.status(400).json({
      error: 'Gemini rejected the request or API key. Check your GEMINI_API_KEY in Settings > Secrets.',
      details: msg,
    });
  }
  if (msg.includes('PERMISSION_DENIED') || err?.status === 403) {
    return res.status(403).json({
      error: 'Permission denied by Gemini API. Please verify your API key in Settings > Secrets.',
      details: msg,
    });
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || err?.status === 429) {
    return res.status(429).json({
      error: 'Gemini API rate limit reached. Wait a moment and try again.',
      details: msg,
    });
  }
  console.error('[Gemini API Error]', err);
  return res.status(500).json({
    error: 'Failed to generate AI response. Please try again.',
    details: msg,
  });
}

const STRATEGIST_SYSTEM_INSTRUCTION = `You are a senior Instagram growth strategist and content director advising Professional (Business and Creator) accounts.
Follow modern Instagram algorithm and SEO best practices:
- Reels-first non-follower discovery combined with Carousels for high saves and Static/Stories for retention & conversion.
- Instagram keyword SEO across Name field, Bio, Captions, On-screen text, and Alt text.
- High-intent engagement signals: DM Shares per reach, Saves per reach, and watch-time/rewatches matter far more than vanity likes.
- Never fabricate exact private competitor analytics; clearly frame competitor observations as strategic estimates based on category patterns and user-provided handles.
- Explicitly list key assumptions when data is partial.
- Keep every single recommendation concrete, tailored to the user's exact niche, products/services, location, audience, and resources. Avoid generic filler advice.`;

const ALLOWED_IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/jpg']);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      hasKey: Boolean(
        process.env.GEMINI_API_KEY &&
          process.env.GEMINI_API_KEY.trim() !== '' &&
          process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
      ),
    });
  });

  // 1. Multimodal Screenshot Analysis
  app.post('/api/gemini/analyze-screenshots', async (req: Request, res: Response) => {
    try {
      const { screenshots, accountSetup } = req.body || {};
      if (!Array.isArray(screenshots) || screenshots.length === 0) {
        return res.status(400).json({ error: 'Please upload at least one screenshot.' });
      }
      if (screenshots.length > 6) {
        return res.status(400).json({ error: 'Maximum 6 screenshots can be analyzed at once.' });
      }

      const ai = getGeminiClient();
      const parts: Array<any> = [];

      for (const shot of screenshots) {
        if (!shot?.dataUrl || typeof shot.dataUrl !== 'string') continue;
        const match = shot.dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
        if (!match) continue;
        const mimeType = match[1].toLowerCase();
        if (!ALLOWED_IMAGE_MIME.has(mimeType)) continue;
        parts.push({
          inlineData: {
            mimeType: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
            data: match[2],
          },
        });
        parts.push({
          text: `Screenshot label: "${String(shot.name || 'image').slice(0, 80)}" (category: ${String(
            shot.category || 'insights'
          )})`,
        });
      }

      if (parts.length === 0) {
        return res.status(400).json({ error: 'No valid PNG/JPEG/WEBP images found.' });
      }

      parts.push({
        text: `Analyze these Instagram screenshots for @${accountSetup?.handle || 'account'} (${
          accountSetup?.niche || 'Creator/Business'
        }).
Extract any visible metrics (followers, following, total posts, reach, impressions, profile visits, website clicks, follower growth, bio text) ONLY if clearly readable in the images (omit or set to 0 if not shown, do not guess numbers).
Provide an actionable visual consistency score (0-100), visual critique, grid observations, and profile observations.`,
      });

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: { parts },
          config: {
            systemInstruction: STRATEGIST_SYSTEM_INSTRUCTION,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                extractedMetricsNote: { type: Type.STRING },
                visualConsistencyScore: { type: Type.INTEGER },
                visualCritique: { type: Type.STRING },
                gridObservations: { type: Type.ARRAY, items: { type: Type.STRING } },
                profileObservations: { type: Type.ARRAY, items: { type: Type.STRING } },
                suggestedMetrics: {
                  type: Type.OBJECT,
                  properties: {
                    followers: { type: Type.INTEGER },
                    following: { type: Type.INTEGER },
                    totalPosts: { type: Type.INTEGER },
                    reach: { type: Type.INTEGER },
                    impressions: { type: Type.INTEGER },
                    profileVisits: { type: Type.INTEGER },
                    websiteClicks: { type: Type.INTEGER },
                    followerGrowth: { type: Type.INTEGER },
                    bioText: { type: Type.STRING },
                  },
                },
              },
              required: [
                'extractedMetricsNote',
                'visualConsistencyScore',
                'visualCritique',
                'gridObservations',
                'profileObservations',
              ],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (err) {
      return handleApiError(res, err);
    }
  });

  // 2. Full Account Audit Report
  app.post('/api/gemini/audit', async (req: Request, res: Response) => {
    try {
      const { accountSetup, dataInput } = req.body || {};
      if (!accountSetup || !dataInput) {
        return res.status(400).json({ error: 'Account setup and metrics data are required.' });
      }

      const ai = getGeminiClient();

      // Strip raw base64 dataUrl from text prompt, include screenshotAnalysis if available
      const sanitizedInput = {
        ...dataInput,
        screenshots: (dataInput.screenshots || []).map((s: any) => ({
          name: s.name,
          category: s.category,
        })),
      };

      const prompt = `Conduct a comprehensive, data-driven Instagram Professional account audit for the following account.
Compute accurate engagement rates from the numbers provided:
- engagementRateByFollowers = ((avgLikes + avgComments + avgSaves + avgShares) / max(followers, 1)) * 100
- engagementRateByReach = ((avgLikes + avgComments + avgSaves + avgShares) / max(reach / 12, avgLikes * 8, 1)) * 100 (or based on estimated per-post reach from 30-day reach and posting frequency)
- saveRatio = (avgSaves / max(avgLikes, 1)) * 100
- shareRatio = (avgShares / max(avgLikes, 1)) * 100

Provide:
1. overallScore (0-100) + 7 subScores (0-100): profileOptimization, contentQuality, consistency, engagement, growth, discoverability, conversion.
2. profileAudit with 3 distinct rewrittenBios tailored to the brandVoice and Instagram SEO.
3. contentAudit (including visual consistency feedback, drawing from screenshotAnalysis if present).
4. engagementAnalysis vs realistic niche benchmarks.
5. hashtagSeoAudit with 3 hashtag sets (Niche, Medium, Broad) of 10-15 tags each.
6. competitorGapAnalysis comparing the user row (isUser: true) and their listed competitors (or typical niche benchmarks if none listed), explicitly flagged as strategic estimates in disclaimer.
7. SWOT analysis.
8. actionPlan (quickWins, thirtyDayFixes, ninetyDayStrategy) with impact (High/Medium/Low) and effort (Low/Medium/High).
9. 4-5 contentPillars whose percentageShare sums to 100, with distinct hex colors (#E1306C, #F56040, #0EA5E9, #10B981, #8B5CF6).
10. postingTimeHeatmap for Mon-Sun across 4 windows ("Morning 8-11", "Midday 12-3", "Evening 5-8", "Night 8-11") with score 1-100 and concise reason, plus bestTimesSummary (top 4 windows).

Account Setup:
${JSON.stringify(accountSetup, null, 2)}

Performance & Profile Data:
${JSON.stringify(sanitizedInput, null, 2)}`;

      const actionItemSchema = {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          impact: { type: Type.STRING },
          effort: { type: Type.STRING },
        },
        required: ['title', 'description', 'impact', 'effort'],
      };

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction: STRATEGIST_SYSTEM_INSTRUCTION,
            thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                overallScore: { type: Type.INTEGER },
                executiveSummary: { type: Type.STRING },
                assumptions: { type: Type.ARRAY, items: { type: Type.STRING } },
                subScores: {
                  type: Type.OBJECT,
                  properties: {
                    profileOptimization: { type: Type.INTEGER },
                    contentQuality: { type: Type.INTEGER },
                    consistency: { type: Type.INTEGER },
                    engagement: { type: Type.INTEGER },
                    growth: { type: Type.INTEGER },
                    discoverability: { type: Type.INTEGER },
                    conversion: { type: Type.INTEGER },
                  },
                  required: [
                    'profileOptimization',
                    'contentQuality',
                    'consistency',
                    'engagement',
                    'growth',
                    'discoverability',
                    'conversion',
                  ],
                },
                profileAudit: {
                  type: Type.OBJECT,
                  properties: {
                    bioClarity: { type: Type.STRING },
                    keywordsFeedback: { type: Type.STRING },
                    ctaFeedback: { type: Type.STRING },
                    linkInBioFeedback: { type: Type.STRING },
                    highlightsFeedback: { type: Type.STRING },
                    usernameNameSeo: { type: Type.STRING },
                    rewrittenBios: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          style: { type: Type.STRING },
                          bio: { type: Type.STRING },
                          rationale: { type: Type.STRING },
                        },
                        required: ['style', 'bio', 'rationale'],
                      },
                    },
                  },
                  required: [
                    'bioClarity',
                    'keywordsFeedback',
                    'ctaFeedback',
                    'linkInBioFeedback',
                    'highlightsFeedback',
                    'usernameNameSeo',
                    'rewrittenBios',
                  ],
                },
                contentAudit: {
                  type: Type.OBJECT,
                  properties: {
                    formatMixAnalysis: { type: Type.STRING },
                    bestPerformingThemes: { type: Type.ARRAY, items: { type: Type.STRING } },
                    worstPerformingThemes: { type: Type.ARRAY, items: { type: Type.STRING } },
                    hookQuality: { type: Type.STRING },
                    captionQuality: { type: Type.STRING },
                    visualConsistency: { type: Type.STRING },
                  },
                  required: [
                    'formatMixAnalysis',
                    'bestPerformingThemes',
                    'worstPerformingThemes',
                    'hookQuality',
                    'captionQuality',
                    'visualConsistency',
                  ],
                },
                engagementAnalysis: {
                  type: Type.OBJECT,
                  properties: {
                    engagementRateByFollowers: { type: Type.NUMBER },
                    engagementRateByReach: { type: Type.NUMBER },
                    nicheBenchmarkFollowers: { type: Type.NUMBER },
                    nicheBenchmarkReach: { type: Type.NUMBER },
                    saveRatio: { type: Type.NUMBER },
                    shareRatio: { type: Type.NUMBER },
                    interpretation: { type: Type.STRING },
                  },
                  required: [
                    'engagementRateByFollowers',
                    'engagementRateByReach',
                    'nicheBenchmarkFollowers',
                    'nicheBenchmarkReach',
                    'saveRatio',
                    'shareRatio',
                    'interpretation',
                  ],
                },
                hashtagSeoAudit: {
                  type: Type.OBJECT,
                  properties: {
                    keywordSeoReview: { type: Type.STRING },
                    altTextAdvice: { type: Type.STRING },
                    hashtagSets: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          tier: { type: Type.STRING },
                          tags: { type: Type.ARRAY, items: { type: Type.STRING } },
                          usageTip: { type: Type.STRING },
                        },
                        required: ['tier', 'tags', 'usageTip'],
                      },
                    },
                  },
                  required: ['keywordSeoReview', 'altTextAdvice', 'hashtagSets'],
                },
                competitorGapAnalysis: {
                  type: Type.OBJECT,
                  properties: {
                    disclaimer: { type: Type.STRING },
                    rows: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          handle: { type: Type.STRING },
                          isUser: { type: Type.BOOLEAN },
                          postingFrequencyEstimate: { type: Type.STRING },
                          primaryFormats: { type: Type.STRING },
                          coreThemes: { type: Type.STRING },
                          brandTone: { type: Type.STRING },
                          keyGapOrAdvantage: { type: Type.STRING },
                        },
                        required: [
                          'handle',
                          'postingFrequencyEstimate',
                          'primaryFormats',
                          'coreThemes',
                          'brandTone',
                          'keyGapOrAdvantage',
                        ],
                      },
                    },
                  },
                  required: ['disclaimer', 'rows'],
                },
                swot: {
                  type: Type.OBJECT,
                  properties: {
                    strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                    weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
                    opportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
                    threats: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ['strengths', 'weaknesses', 'opportunities', 'threats'],
                },
                actionPlan: {
                  type: Type.OBJECT,
                  properties: {
                    quickWins: { type: Type.ARRAY, items: actionItemSchema },
                    thirtyDayFixes: { type: Type.ARRAY, items: actionItemSchema },
                    ninetyDayStrategy: { type: Type.ARRAY, items: actionItemSchema },
                  },
                  required: ['quickWins', 'thirtyDayFixes', 'ninetyDayStrategy'],
                },
                contentPillars: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      name: { type: Type.STRING },
                      description: { type: Type.STRING },
                      exampleTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
                      recommendedFormats: { type: Type.ARRAY, items: { type: Type.STRING } },
                      percentageShare: { type: Type.INTEGER },
                      color: { type: Type.STRING },
                    },
                    required: [
                      'id',
                      'name',
                      'description',
                      'exampleTopics',
                      'recommendedFormats',
                      'percentageShare',
                      'color',
                    ],
                  },
                },
                postingTimeHeatmap: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      day: { type: Type.STRING },
                      slots: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            window: { type: Type.STRING },
                            score: { type: Type.INTEGER },
                            reason: { type: Type.STRING },
                          },
                          required: ['window', 'score', 'reason'],
                        },
                      },
                    },
                    required: ['day', 'slots'],
                  },
                },
                bestTimesSummary: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      dayOrWindow: { type: Type.STRING },
                      time: { type: Type.STRING },
                      reason: { type: Type.STRING },
                    },
                    required: ['dayOrWindow', 'time', 'reason'],
                  },
                },
              },
              required: [
                'overallScore',
                'executiveSummary',
                'assumptions',
                'subScores',
                'profileAudit',
                'contentAudit',
                'engagementAnalysis',
                'hashtagSeoAudit',
                'competitorGapAnalysis',
                'swot',
                'actionPlan',
                'contentPillars',
                'postingTimeHeatmap',
                'bestTimesSummary',
              ],
            },
          },
        })
      );

      const report = JSON.parse((response.text ?? '{}').trim());
      report.generatedAt = new Date().toISOString();
      return res.json(report);
    } catch (err) {
      return handleApiError(res, err);
    }
  });

  // 3. Auto-suggest relevant Indian and Global holidays / awareness days
  app.post('/api/gemini/suggest-events', async (req: Request, res: Response) => {
    try {
      const { startDate, duration, location, niche } = req.body || {};
      const ai = getGeminiClient();

      const prompt = `Suggest 8-12 relevant Indian and global holidays, festivals, seasonal moments, and industry awareness days occurring within ${duration || 30} days starting from ${
        startDate || new Date().toISOString().slice(0, 10)
      } for an Instagram account in "${niche || 'General'}" located in "${location || 'India / Global'}".
Return concise labels like "May 12 - Mother's Day" or "Nov 1 - Diwali".`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction: STRATEGIST_SYSTEM_INSTRUCTION,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                events: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['events'],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{"events":[]}').trim());
      return res.json(parsed);
    } catch (err) {
      return handleApiError(res, err);
    }
  });

  // 4. Calendar Batch Generation (7-day batch to avoid truncation on 30/90-day plans)
  app.post('/api/gemini/calendar-batch', async (req: Request, res: Response) => {
    try {
      const {
        accountSetup,
        auditReport,
        calendarConfig,
        batchStartDate,
        batchDays,
        postsInBatch,
        batchIndex,
        totalBatches,
        existingTitles,
      } = req.body || {};

      if (!accountSetup || !calendarConfig || !batchStartDate) {
        return res.status(400).json({ error: 'Missing required calendar batch parameters.' });
      }

      const ai = getGeminiClient();

      const pillarsSummary = (auditReport?.contentPillars || []).map((p: any) => ({
        name: p.name,
        weight: calendarConfig.pillarWeights?.[p.id] ?? p.percentageShare,
        topics: p.exampleTopics,
      }));

      const prompt = `Generate batch ${batchIndex + 1} of ${totalBatches} of a bespoke Instagram content calendar.
Window: ${batchDays} days starting ${batchStartDate}.
Number of posts to generate in this batch: ${postsInBatch} (distributed naturally across the ${batchDays} days, avoiding bunching formats consecutively).
Language: ${calendarConfig.language || 'English'} (if Hinglish, blend crisp conversational English with natural Hindi phrases in Latin script).
Campaign Theme: ${calendarConfig.campaignTheme || 'Evergreen growth & authority'}
Target Format Split (%): ${JSON.stringify(calendarConfig.formatSplit)}
Festivals/Events to weave in if dates align: ${JSON.stringify(calendarConfig.festivalsAndEvents || [])}
Content Pillars & Weights: ${JSON.stringify(pillarsSummary)}
Account Context: @${accountSetup.handle}, Niche: ${accountSetup.customNiche || accountSetup.niche}, Location: ${accountSetup.location}, Voice: ${accountSetup.brandVoice}, Goal: ${accountSetup.primaryGoal}, Products/Services: ${accountSetup.productsOrServices}, Resources: ${JSON.stringify(accountSetup.contentResources)}
Avoid repeating these already-planned titles: ${JSON.stringify((existingTitles || []).slice(-25))}

For EVERY entry:
- date must be YYYY-MM-DD strictly within ${batchStartDate} through +${batchDays - 1} days.
- dayOfWeek must match that calendar date.
- format must be one of: Reel, Carousel, Static, Story, Live.
- funnelStage must be one of: Awareness, Consideration, Conversion, Retention.
- status must be "Idea".
- talkingPointsOrSlides: 4-7 crisp bullet points or slide-by-slide outline.
- reelScriptOrShotList: detailed 30-45s script or shot list (or visual layout note if Carousel/Static).
- fullCaption: ready-to-post caption in ${calendarConfig.language || 'English'} with line breaks and strong CTA.
- hashtags: 10-15 relevant tags (with # prefix).
- storyIdeas: 2-3 companion Story ideas for that day (type: Poll, Quiz, Q&A, or BTS).`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction: STRATEGIST_SYSTEM_INSTRUCTION,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                entries: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      date: { type: Type.STRING },
                      dayOfWeek: { type: Type.STRING },
                      suggestedTime: { type: Type.STRING },
                      timeReason: { type: Type.STRING },
                      pillar: { type: Type.STRING },
                      format: { type: Type.STRING },
                      funnelStage: { type: Type.STRING },
                      title: { type: Type.STRING },
                      hook: { type: Type.STRING },
                      talkingPointsOrSlides: { type: Type.ARRAY, items: { type: Type.STRING } },
                      reelScriptOrShotList: { type: Type.STRING },
                      onScreenText: { type: Type.STRING },
                      audioDirection: { type: Type.STRING },
                      fullCaption: { type: Type.STRING },
                      cta: { type: Type.STRING },
                      hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                      altText: { type: Type.STRING },
                      creativeBrief: { type: Type.STRING },
                      storyIdeas: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            type: { type: Type.STRING },
                            prompt: { type: Type.STRING },
                          },
                          required: ['type', 'prompt'],
                        },
                      },
                      goalKpi: { type: Type.STRING },
                      status: { type: Type.STRING },
                    },
                    required: [
                      'date',
                      'dayOfWeek',
                      'suggestedTime',
                      'timeReason',
                      'pillar',
                      'format',
                      'funnelStage',
                      'title',
                      'hook',
                      'talkingPointsOrSlides',
                      'reelScriptOrShotList',
                      'onScreenText',
                      'audioDirection',
                      'fullCaption',
                      'cta',
                      'hashtags',
                      'altText',
                      'creativeBrief',
                      'storyIdeas',
                      'goalKpi',
                      'status',
                    ],
                  },
                },
              },
              required: ['entries'],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{"entries":[]}').trim());
      return res.json(parsed);
    } catch (err) {
      return handleApiError(res, err);
    }
  });

  // 5. Per-Entry AI Actions (Regenerate, Rewrite Tone, 5 Hooks, Convert Format)
  app.post('/api/gemini/entry-action', async (req: Request, res: Response) => {
    try {
      const { action, entry, accountSetup, targetTone, targetFormat, language } = req.body || {};
      if (!action || !entry) {
        return res.status(400).json({ error: 'Action and entry are required.' });
      }

      const ai = getGeminiClient();

      if (action === 'hook_variations') {
        const response = await withRetry(() =>
          ai.models.generateContent({
            model: MODEL_NAME,
            contents: `Create 5 scroll-stopping Instagram hook variations (first 3 seconds / opening line) for this post in ${
              language || 'English'
            } for @${accountSetup?.handle || 'account'} (${accountSetup?.niche || ''}):
Title: ${entry.title}
Format: ${entry.format}
Current Hook: ${entry.hook}`,
            config: {
              systemInstruction: STRATEGIST_SYSTEM_INSTRUCTION,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  hooks: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        angle: { type: Type.STRING },
                        hookText: { type: Type.STRING },
                      },
                      required: ['angle', 'hookText'],
                    },
                  },
                },
                required: ['hooks'],
              },
            },
          })
        );
        return res.json(JSON.parse((response.text ?? '{"hooks":[]}').trim()));
      }

      if (action === 'rewrite_tone') {
        const response = await withRetry(() =>
          ai.models.generateContent({
            model: MODEL_NAME,
            contents: `Rewrite the following Instagram caption and CTA in a "${targetTone || 'bold'}" brand voice in ${
              language || 'English'
            } for @${accountSetup?.handle || 'account'} (${accountSetup?.niche || ''}). Keep it authentic and specific.
Title: ${entry.title}
Original Caption: ${entry.fullCaption}
Original CTA: ${entry.cta}`,
            config: {
              systemInstruction: STRATEGIST_SYSTEM_INSTRUCTION,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  fullCaption: { type: Type.STRING },
                  cta: { type: Type.STRING },
                },
                required: ['fullCaption', 'cta'],
              },
            },
          })
        );
        return res.json(JSON.parse((response.text ?? '{}').trim()));
      }

      // 'regenerate' or 'convert_format'
      const desiredFormat = action === 'convert_format' ? targetFormat || 'Reel' : entry.format;
      const prompt =
        action === 'convert_format'
          ? `Convert this Instagram content plan entry into a full "${desiredFormat}" format (e.g., full Reel shot list / Carousel slide-by-slide outline / Story series) while keeping the same date (${entry.date}) and core topic, adapted in ${
              language || 'English'
            } for @${accountSetup?.handle || 'account'} (${accountSetup?.niche || ''}).
Original Entry: ${JSON.stringify(entry)}`
          : `Regenerate a fresh, stronger alternative for this Instagram calendar entry on ${entry.date} (${entry.dayOfWeek}) under pillar "${entry.pillar}" in ${
              language || 'English'
            } for @${accountSetup?.handle || 'account'} (${accountSetup?.niche || ''}).
Current Entry to replace: ${JSON.stringify(entry)}`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction: STRATEGIST_SYSTEM_INSTRUCTION,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                suggestedTime: { type: Type.STRING },
                timeReason: { type: Type.STRING },
                format: { type: Type.STRING },
                funnelStage: { type: Type.STRING },
                title: { type: Type.STRING },
                hook: { type: Type.STRING },
                talkingPointsOrSlides: { type: Type.ARRAY, items: { type: Type.STRING } },
                reelScriptOrShotList: { type: Type.STRING },
                onScreenText: { type: Type.STRING },
                audioDirection: { type: Type.STRING },
                fullCaption: { type: Type.STRING },
                cta: { type: Type.STRING },
                hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                altText: { type: Type.STRING },
                creativeBrief: { type: Type.STRING },
                storyIdeas: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      type: { type: Type.STRING },
                      prompt: { type: Type.STRING },
                    },
                    required: ['type', 'prompt'],
                  },
                },
                goalKpi: { type: Type.STRING },
              },
              required: [
                'suggestedTime',
                'timeReason',
                'format',
                'funnelStage',
                'title',
                'hook',
                'talkingPointsOrSlides',
                'reelScriptOrShotList',
                'onScreenText',
                'audioDirection',
                'fullCaption',
                'cta',
                'hashtags',
                'altText',
                'creativeBrief',
                'storyIdeas',
                'goalKpi',
              ],
            },
          },
        })
      );

      return res.json(JSON.parse((response.text ?? '{}').trim()));
    } catch (err) {
      return handleApiError(res, err);
    }
  });

  // 6. Generate 50 Content Ideas by Pillar
  app.post('/api/gemini/ideas-bank', async (req: Request, res: Response) => {
    try {
      const { accountSetup, pillars, language } = req.body || {};
      if (!accountSetup) {
        return res.status(400).json({ error: 'Account setup is required.' });
      }

      const ai = getGeminiClient();
      const pillarList = (pillars || []).map((p: any) => p.name);

      const prompt = `Generate exactly 50 high-performing, niche-specific Instagram content ideas distributed across these content pillars: ${JSON.stringify(
        pillarList.length ? pillarList : ['Education & Value', 'Behind the Scenes', 'Social Proof', 'Product Spotlight']
      )}.
Language: ${language || 'English'}.
Account: @${accountSetup.handle}, Niche: ${accountSetup.customNiche || accountSetup.niche}, Products/Services: ${
        accountSetup.productsOrServices
      }, Audience: ${JSON.stringify(accountSetup.targetAudience)}, Goal: ${accountSetup.primaryGoal}.
Mix formats (Reel, Carousel, Static, Story, Live) and funnel stages (Awareness, Consideration, Conversion, Retention). Keep each idea crisp, non-generic, and ready to drag onto a calendar.`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction: STRATEGIST_SYSTEM_INSTRUCTION,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                ideas: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      pillar: { type: Type.STRING },
                      format: { type: Type.STRING },
                      title: { type: Type.STRING },
                      hook: { type: Type.STRING },
                      funnelStage: { type: Type.STRING },
                      goalKpi: { type: Type.STRING },
                      notes: { type: Type.STRING },
                    },
                    required: ['pillar', 'format', 'title', 'hook', 'funnelStage', 'goalKpi', 'notes'],
                  },
                },
              },
              required: ['ideas'],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{"ideas":[]}').trim());
      return res.json(parsed);
    } catch (err) {
      return handleApiError(res, err);
    }
  });

  // 7. Monthly Progress Comparison Analysis
  app.post('/api/gemini/monthly-compare', async (req: Request, res: Response) => {
    try {
      const { accountSetup, previousSnapshot, newSnapshot } = req.body || {};
      if (!previousSnapshot || !newSnapshot) {
        return res.status(400).json({ error: 'Previous and new monthly metrics are required.' });
      }

      const ai = getGeminiClient();

      const prompt = `Compare the previous Instagram performance snapshot against the new monthly snapshot for @${
        accountSetup?.handle || 'account'
      } (${accountSetup?.niche || ''}) and provide a concise, actionable 3-paragraph executive summary highlighting wins, bottlenecks, and 3 concrete adjustments for next month.
Previous: ${JSON.stringify(previousSnapshot)}
New: ${JSON.stringify(newSnapshot)}`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction: STRATEGIST_SYSTEM_INSTRUCTION,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summary: { type: Type.STRING },
              },
              required: ['summary'],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (err) {
      return handleApiError(res, err);
    }
  });

  const distPath = path.resolve(__dirname, 'dist');
  const hasDist = fs.existsSync(path.join(distPath, 'index.html'));
  const isDev = process.env.NODE_ENV === 'development';

  if (isDev || (!hasDist && process.env.NODE_ENV !== 'production')) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`InstaAudit & Planner server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
