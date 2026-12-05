import React, { useState } from 'react';
import Papa from 'papaparse';
import {
  Upload,
  Image as ImageIcon,
  Sparkles,
  Plus,
  Trash2,
  ArrowLeft,
  Loader2,
  FileSpreadsheet,
  CheckCircle2,
} from 'lucide-react';
import {
  AccountSetup,
  ContentFormat,
  DataInput,
  PostPerformance,
  UploadedScreenshot,
} from '../../types/instagram';
import { analyzeScreenshotsWithGemini } from '../../services/gemini';
import { ErrorAlert, MetricTooltip } from '../ui/CommonUI';

interface CsvMappingState {
  headers: string[];
  rows: Record<string, string>[];
  colType: string;
  colCaption: string;
  colLikes: string;
  colComments: string;
  colSaves: string;
  colShares: string;
  colReach: string;
}

export function DataInputStep({
  accountSetup,
  value,
  onChange,
  onBack,
  onRunAudit,
  isAuditing,
  auditError,
  onLoadSample,
}: {
  accountSetup: AccountSetup;
  value: DataInput;
  onChange: (next: DataInput) => void;
  onBack: () => void;
  onRunAudit: () => void;
  isAuditing: boolean;
  auditError: string;
  onLoadSample: () => void;
}) {
  const [activeTab, setActiveTab] = useState<'manual' | 'csv' | 'screenshots'>('manual');
  const [csvState, setCsvState] = useState<CsvMappingState | null>(null);
  const [csvMessage, setCsvMessage] = useState('');
  const [analyzingShots, setAnalyzingShots] = useState(false);
  const [shotError, setShotError] = useState('');

  const handleCsvOrJsonUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvMessage('');

    if (file.name.toLowerCase().endsWith('.json')) {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || '{}'));
          const items = Array.isArray(parsed) ? parsed : parsed.posts || parsed.data || [];
          if (!Array.isArray(items) || items.length === 0) {
            setCsvMessage('JSON parsed, but no post metrics array was found.');
            return;
          }
          const headers = Object.keys(items[0]);
          setCsvState({
            headers,
            rows: items,
            colType: headers.find((h) => /type|format/i.test(h)) || headers[0] || '',
            colCaption: headers.find((h) => /caption|title|desc/i.test(h)) || headers[1] || '',
            colLikes: headers.find((h) => /like/i.test(h)) || '',
            colComments: headers.find((h) => /comment/i.test(h)) || '',
            colSaves: headers.find((h) => /save|bookmark/i.test(h)) || '',
            colShares: headers.find((h) => /share/i.test(h)) || '',
            colReach: headers.find((h) => /reach|impression/i.test(h)) || '',
          });
        } catch {
          setCsvMessage('Could not parse JSON file. Please check formatting.');
        }
      };
      reader.readAsText(file);
      return;
    }

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const headers = results.meta.fields || [];
        if (headers.length === 0 || results.data.length === 0) {
          setCsvMessage('CSV file appears empty or missing column headers.');
          return;
        }
        setCsvState({
          headers,
          rows: results.data,
          colType: headers.find((h) => /type|format/i.test(h)) || headers[0] || '',
          colCaption: headers.find((h) => /caption|title|desc/i.test(h)) || headers[1] || '',
          colLikes: headers.find((h) => /like/i.test(h)) || '',
          colComments: headers.find((h) => /comment/i.test(h)) || '',
          colSaves: headers.find((h) => /save|bookmark/i.test(h)) || '',
          colShares: headers.find((h) => /share/i.test(h)) || '',
          colReach: headers.find((h) => /reach|impression/i.test(h)) || '',
        });
      },
      error: () => setCsvMessage('Failed to read CSV file.'),
    });
  };

  const applyCsvMapping = () => {
    if (!csvState) return;
    const num = (v: unknown) => {
      const n = Number(String(v ?? '0').replace(/[^0-9.-]/g, ''));
      return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0;
    };

    const normalizeFormat = (raw: string): ContentFormat => {
      const lower = (raw || '').toLowerCase();
      if (lower.includes('reel') || lower.includes('video')) return 'Reel';
      if (lower.includes('carousel') || lower.includes('album') || lower.includes('sidecar')) return 'Carousel';
      if (lower.includes('story')) return 'Story';
      if (lower.includes('live')) return 'Live';
      return 'Static';
    };

    const parsedPosts: Array<PostPerformance & { score: number }> = csvState.rows.map((r, i) => {
      const likes = num(r[csvState.colLikes]);
      const comments = num(r[csvState.colComments]);
      const saves = num(r[csvState.colSaves]);
      const shares = num(r[csvState.colShares]);
      return {
        id: `csv-${Date.now()}-${i}`,
        type: normalizeFormat(String(r[csvState.colType] || 'Static')),
        captionSnippet: String(r[csvState.colCaption] || `Imported post #${i + 1}`).slice(0, 140),
        likes,
        comments,
        saves,
        shares,
        score: likes + comments * 2 + saves * 4 + shares * 4,
      };
    });

    const count = parsedPosts.length || 1;
    const avgLikes = Math.round(parsedPosts.reduce((s, p) => s + p.likes, 0) / count);
    const avgComments = Math.round(parsedPosts.reduce((s, p) => s + p.comments, 0) / count);
    const avgSaves = Math.round(parsedPosts.reduce((s, p) => s + p.saves, 0) / count);
    const avgShares = Math.round(parsedPosts.reduce((s, p) => s + p.shares, 0) / count);
    const totalReach = csvState.colReach
      ? parsedPosts.reduce((s, _, idx) => s + num(csvState.rows[idx][csvState.colReach]), 0)
      : value.last30Days.reach;

    const sortedDesc = [...parsedPosts].sort((a, b) => b.score - a.score);
    const topPosts = sortedDesc.slice(0, 5).map(({ score: _s, ...p }) => p);
    const bottomPosts = [...sortedDesc].reverse().slice(0, 5).map(({ score: _s, ...p }) => p);

    const reelsCount = parsedPosts.filter((p) => p.type === 'Reel').length;
    const carCount = parsedPosts.filter((p) => p.type === 'Carousel').length;
    const statCount = parsedPosts.filter((p) => p.type === 'Static').length;
    const storyCount = parsedPosts.filter((p) => p.type === 'Story').length;
    const totalTyped = reelsCount + carCount + statCount + storyCount || 1;

    onChange({
      ...value,
      last30Days: {
        ...value.last30Days,
        avgLikes,
        avgComments,
        avgSaves,
        avgShares,
        reach: totalReach || value.last30Days.reach,
      },
      contentMix: {
        reelsPct: Math.round((reelsCount / totalTyped) * 100),
        carouselsPct: Math.round((carCount / totalTyped) * 100),
        staticPct: Math.round((statCount / totalTyped) * 100),
        storiesPct: Math.round((storyCount / totalTyped) * 100),
      },
      topPosts,
      bottomPosts,
    });

    setCsvMessage(
      `Imported ${parsedPosts.length} posts! Updated 30-day averages, format mix, and top/bottom 5 posts.`
    );
  };

  const handleScreenshotUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    category: UploadedScreenshot['category']
  ) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setShotError('');

    const remaining = 6 - value.screenshots.length;
    if (remaining <= 0) {
      setShotError('Maximum 6 screenshots allowed per audit.');
      return;
    }

    const toProcess = files.slice(0, remaining);
    const readAsDataUrl = (file: File) =>
      new Promise<UploadedScreenshot>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () =>
          resolve({
            id: `shot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: file.name,
            category,
            mimeType: file.type || 'image/png',
            dataUrl: String(reader.result || ''),
          });
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

    try {
      const loaded = await Promise.all(toProcess.map(readAsDataUrl));
      onChange({ ...value, screenshots: [...value.screenshots, ...loaded] });
    } catch {
      setShotError('Could not read one of the selected image files.');
    }
  };

  const runScreenshotVision = async () => {
    if (value.screenshots.length === 0) return;
    setAnalyzingShots(true);
    setShotError('');
    try {
      const analysis = await analyzeScreenshotsWithGemini(value.screenshots, accountSetup);
      const sm = analysis.suggestedMetrics || {};
      onChange({
        ...value,
        screenshotAnalysis: analysis,
        profileMetrics: {
          ...value.profileMetrics,
          followers: sm.followers && sm.followers > 0 ? sm.followers : value.profileMetrics.followers,
          following: sm.following && sm.following > 0 ? sm.following : value.profileMetrics.following,
          totalPosts: sm.totalPosts && sm.totalPosts > 0 ? sm.totalPosts : value.profileMetrics.totalPosts,
          bioText: sm.bioText ? sm.bioText : value.profileMetrics.bioText,
        },
        last30Days: {
          ...value.last30Days,
          reach: sm.reach && sm.reach > 0 ? sm.reach : value.last30Days.reach,
          impressions: sm.impressions && sm.impressions > 0 ? sm.impressions : value.last30Days.impressions,
          profileVisits: sm.profileVisits && sm.profileVisits > 0 ? sm.profileVisits : value.last30Days.profileVisits,
          websiteClicks: sm.websiteClicks && sm.websiteClicks > 0 ? sm.websiteClicks : value.last30Days.websiteClicks,
          followerGrowth:
            sm.followerGrowth !== undefined && sm.followerGrowth !== 0
              ? sm.followerGrowth
              : value.last30Days.followerGrowth,
        },
      });
    } catch (err: any) {
      setShotError(err?.message || 'Screenshot analysis failed.');
    } finally {
      setAnalyzingShots(false);
    }
  };

  const addPostRow = (listKey: 'topPosts' | 'bottomPosts') => {
    if (value[listKey].length >= 5) return;
    const blank: PostPerformance = {
      id: `${listKey}-${Date.now()}`,
      type: 'Reel',
      captionSnippet: '',
      likes: 0,
      comments: 0,
      saves: 0,
      shares: 0,
    };
    onChange({ ...value, [listKey]: [...value[listKey], blank] });
  };

  const updatePostRow = (
    listKey: 'topPosts' | 'bottomPosts',
    id: string,
    patch: Partial<PostPerformance>
  ) => {
    onChange({
      ...value,
      [listKey]: value[listKey].map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
  };

  const removePostRow = (listKey: 'topPosts' | 'bottomPosts', id: string) => {
    onChange({
      ...value,
      [listKey]: value[listKey].filter((p) => p.id !== id),
    });
  };

  const mixTotal =
    value.contentMix.reelsPct +
    value.contentMix.carouselsPct +
    value.contentMix.staticPct +
    value.contentMix.storiesPct;

  return (
    <div className="space-y-6">
      {/* Input Method Switcher */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Step 2: Profile & Insights Data Input
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Combine manual metrics, CSV/JSON Insights exports, and up to 6 screenshots for Gemini Vision critique.
            </p>
          </div>
          <button
            type="button"
            onClick={onLoadSample}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            Load Sample Data
          </button>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 gap-1">
          {[
            { id: 'manual' as const, label: 'Manual Metrics & Posts' },
            { id: 'csv' as const, label: 'CSV / JSON Import' },
            { id: 'screenshots' as const, label: `Screenshots (${value.screenshots.length}/6)` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {auditError && <ErrorAlert message={auditError} />}

      {/* Tab 1: Manual Metrics */}
      {activeTab === 'manual' && (
        <div className="space-y-6">
          {/* Profile Metrics */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Profile Snapshot
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Followers</label>
                <input
                  type="number"
                  min={0}
                  value={value.profileMetrics.followers}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      profileMetrics: { ...value.profileMetrics, followers: Number(e.target.value) || 0 },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Following</label>
                <input
                  type="number"
                  min={0}
                  value={value.profileMetrics.following}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      profileMetrics: { ...value.profileMetrics, following: Number(e.target.value) || 0 },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Total Posts</label>
                <input
                  type="number"
                  min={0}
                  value={value.profileMetrics.totalPosts}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      profileMetrics: { ...value.profileMetrics, totalPosts: Number(e.target.value) || 0 },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Highlights Count</label>
                <input
                  type="number"
                  min={0}
                  value={value.profileMetrics.highlightsCount}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      profileMetrics: {
                        ...value.profileMetrics,
                        highlightsCount: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Current Bio Text
                </label>
                <textarea
                  rows={3}
                  value={value.profileMetrics.bioText}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      profileMetrics: { ...value.profileMetrics, bioText: e.target.value },
                    })
                  }
                  placeholder="Paste your exact Instagram bio lines..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm"
                />
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                    Link in Bio URL / Destination
                  </label>
                  <input
                    type="text"
                    value={value.profileMetrics.linkInBio}
                    onChange={(e) =>
                      onChange({
                        ...value,
                        profileMetrics: { ...value.profileMetrics, linkInBio: e.target.value },
                      })
                    }
                    placeholder="https://yoursite.com/links"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                    Profile Photo Style
                  </label>
                  <input
                    type="text"
                    value={value.profileMetrics.profilePhotoStyle}
                    onChange={(e) =>
                      onChange({
                        ...value,
                        profileMetrics: { ...value.profileMetrics, profilePhotoStyle: e.target.value },
                      })
                    }
                    placeholder="e.g. Founder headshot on bright backdrop or minimalist wordmark"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Last 30 Days Performance */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Last 30 Days Performance (Instagram Insights)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {[
                { key: 'avgLikes' as const, label: 'Avg Likes / post', tip: 'Average likes across posts published in the last 30 days.' },
                { key: 'avgComments' as const, label: 'Avg Comments', tip: 'Average comments per post; strong conversation signal.' },
                { key: 'avgSaves' as const, label: 'Avg Saves', tip: 'Bookmarks per post — one of Instagram’s strongest value signals.' },
                { key: 'avgShares' as const, label: 'Avg Shares', tip: 'DM & Story reshares per post — primary driver of non-follower viral reach.' },
                { key: 'reach' as const, label: '30d Accounts Reached', tip: 'Unique accounts that saw your content in the last 30 days.' },
                { key: 'impressions' as const, label: '30d Impressions', tip: 'Total views including repeat watches.' },
                { key: 'profileVisits' as const, label: '30d Profile Visits', tip: 'Users curious enough to check your bio and grid.' },
                { key: 'websiteClicks' as const, label: '30d Link Clicks', tip: 'External link taps from bio or Stories.' },
                { key: 'followerGrowth' as const, label: '30d Net Follower Growth', tip: 'New followers minus unfollows over 30 days.' },
              ].map((field) => (
                <div key={field.key}>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                    {field.label}
                    <MetricTooltip label={field.label} description={field.tip} />
                  </label>
                  <input
                    type="number"
                    value={value.last30Days[field.key]}
                    onChange={(e) =>
                      onChange({
                        ...value,
                        last30Days: {
                          ...value.last30Days,
                          [field.key]: Number(e.target.value) || 0,
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm tabular-nums"
                  />
                </div>
              ))}
            </div>

            {/* Content Mix */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Current Content Format Mix (%)
                </span>
                <span
                  className={`text-xs font-mono tabular-nums ${
                    mixTotal === 100
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  Total: {mixTotal}% {mixTotal !== 100 ? '(aim for 100%)' : ''}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { key: 'reelsPct' as const, label: 'Reels %' },
                  { key: 'carouselsPct' as const, label: 'Carousels %' },
                  { key: 'staticPct' as const, label: 'Static %' },
                  { key: 'storiesPct' as const, label: 'Stories %' },
                ].map((m) => (
                  <div key={m.key}>
                    <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      {m.label}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={value.contentMix[m.key]}
                      onChange={(e) =>
                        onChange({
                          ...value,
                          contentMix: {
                            ...value.contentMix,
                            [m.key]: Number(e.target.value) || 0,
                          },
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm tabular-nums"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Top 5 and Bottom 5 Posts */}
          {(['topPosts', 'bottomPosts'] as const).map((listKey) => {
            const isTop = listKey === 'topPosts';
            const rows = value[listKey];
            return (
              <div
                key={listKey}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {isTop ? 'Top 5 Performing Posts' : 'Bottom 5 Performing Posts'}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {isTop
                        ? 'Helps Gemini spot winning hooks, themes, and high-save formats.'
                        : 'Helps Gemini pinpoint what is dragging down reach or conversion.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => addPostRow(listKey)}
                    disabled={rows.length >= 5}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Post
                  </button>
                </div>

                {rows.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3">
                    No posts added yet. Click "Add Post" or import via CSV.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {rows.map((post) => (
                      <div
                        key={post.id}
                        className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-center p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60"
                      >
                        <div className="lg:col-span-2">
                          <select
                            value={post.type}
                            onChange={(e) =>
                              updatePostRow(listKey, post.id, {
                                type: e.target.value as ContentFormat,
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          >
                            <option value="Reel">Reel</option>
                            <option value="Carousel">Carousel</option>
                            <option value="Static">Static</option>
                            <option value="Story">Story</option>
                            <option value="Live">Live</option>
                          </select>
                        </div>
                        <div className="lg:col-span-5">
                          <input
                            type="text"
                            value={post.captionSnippet}
                            onChange={(e) =>
                              updatePostRow(listKey, post.id, { captionSnippet: e.target.value })
                            }
                            placeholder="Caption hook or topic summary..."
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                        </div>
                        <div className="lg:col-span-4 grid grid-cols-4 gap-1.5">
                          {(
                            [
                              ['likes', 'Likes'],
                              ['comments', 'Comm'],
                              ['saves', 'Saves'],
                              ['shares', 'Shares'],
                            ] as const
                          ).map(([k, lbl]) => (
                            <input
                              key={k}
                              type="number"
                              min={0}
                              aria-label={lbl}
                              title={lbl}
                              placeholder={lbl}
                              value={post[k]}
                              onChange={(e) =>
                                updatePostRow(listKey, post.id, {
                                  [k]: Number(e.target.value) || 0,
                                })
                              }
                              className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs tabular-nums"
                            />
                          ))}
                        </div>
                        <div className="lg:col-span-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => removePostRow(listKey, post.id)}
                            aria-label="Delete post row"
                            className="p-1.5 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 2: CSV / JSON Upload with Column Mapping */}
      {activeTab === 'csv' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex items-start gap-3">
            <FileSpreadsheet className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Upload Instagram Insights CSV or JSON Export
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Export your post performance from Meta Business Suite or Instagram Insights, upload it here, and map the columns below.
              </p>
            </div>
          </div>

          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 cursor-pointer hover:border-rose-400 transition-colors">
            <Upload className="w-7 h-7 text-slate-400 mb-2" />
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Click to select `.csv` or `.json` file
            </span>
            <span className="text-xs text-slate-400 mt-1">Processed locally in your browser</span>
            <input
              type="file"
              accept=".csv,.json,text/csv,application/json"
              onChange={handleCsvOrJsonUpload}
              className="hidden"
            />
          </label>

          {csvMessage && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{csvMessage}</span>
            </div>
          )}

          {csvState && (
            <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Column Mapping ({csvState.rows.length} rows detected)
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(
                  [
                    ['colType', 'Post Type / Format'],
                    ['colCaption', 'Caption / Title'],
                    ['colLikes', 'Likes'],
                    ['colComments', 'Comments'],
                    ['colSaves', 'Saves'],
                    ['colShares', 'Shares'],
                    ['colReach', 'Reach (Optional)'],
                  ] as const
                ).map(([field, label]) => (
                  <div key={field}>
                    <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                      {label}
                    </label>
                    <select
                      value={csvState[field]}
                      onChange={(e) =>
                        setCsvState({ ...csvState, [field]: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    >
                      <option value="">— Skip —</option>
                      {csvState.headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={applyCsvMapping}
                className="px-4 py-2 text-xs font-semibold rounded-xl ig-gradient-bg text-white"
              >
                Import Mapped Metrics into Audit
              </button>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Screenshots Upload (up to 6) + Multimodal Vision */}
      {activeTab === 'screenshots' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Screenshot Upload & Gemini Vision Analysis (up to 6 images)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Upload screenshots of your Profile header, 9-grid feed, and Insights overview. Gemini extracts visible metrics and critiques visual consistency.
              </p>
            </div>
            <button
              type="button"
              disabled={value.screenshots.length === 0 || analyzingShots}
              onClick={runScreenshotVision}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl ig-gradient-bg text-white disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              {analyzingShots ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Analyzing Screenshots...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  Analyze with Gemini Vision
                </>
              )}
            </button>
          </div>

          {shotError && <ErrorAlert message={shotError} onDismiss={() => setShotError('')} />}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(
              [
                ['profile', 'Profile Header Screenshot'],
                ['grid', 'Feed / Reels Grid Screenshot'],
                ['insights', 'Instagram Insights Screen'],
              ] as const
            ).map(([cat, label]) => (
              <label
                key={cat}
                className="flex flex-col items-center justify-center p-5 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-rose-400 cursor-pointer text-center transition-colors"
              >
                <ImageIcon className="w-5 h-5 text-slate-400 mb-1.5" />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {label}
                </span>
                <span className="text-[11px] text-slate-400 mt-0.5">PNG, JPG, WebP</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  onChange={(e) => handleScreenshotUpload(e, cat)}
                  className="hidden"
                />
              </label>
            ))}
          </div>

          {value.screenshots.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {value.screenshots.map((shot) => (
                <div
                  key={shot.id}
                  className="relative group rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800"
                >
                  <img
                    src={shot.dataUrl}
                    alt={shot.name}
                    className="w-full h-32 object-cover"
                  />
                  <div className="p-1.5 text-[11px] truncate text-slate-600 dark:text-slate-300">
                    {shot.category} · {shot.name}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...value,
                        screenshots: value.screenshots.filter((s) => s.id !== shot.id),
                      })
                    }
                    aria-label={`Remove ${shot.name}`}
                    className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-slate-900/75 text-white hover:bg-rose-600"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {value.screenshotAnalysis && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 dark:text-white">
                  Gemini Vision Findings
                </span>
                <span className="font-mono font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  Visual Consistency: {value.screenshotAnalysis.visualConsistencyScore}/100
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-300">
                {value.screenshotAnalysis.extractedMetricsNote}
              </p>
              <p className="text-slate-700 dark:text-slate-200">
                {value.screenshotAnalysis.visualCritique}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Footer Actions */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Account Setup
        </button>

        <button
          type="button"
          disabled={isAuditing}
          onClick={onRunAudit}
          className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold rounded-xl ig-gradient-bg text-white hover:opacity-95 disabled:opacity-50"
        >
          {isAuditing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Running Gemini Strategy Audit...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Generate AI Audit Report
            </>
          )}
        </button>
      </div>
    </div>
  );
}
