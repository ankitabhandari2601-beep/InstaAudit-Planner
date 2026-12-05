export type AccountType = 'Business' | 'Creator';

export type PrimaryGoal =
  | 'brand_awareness'
  | 'leads'
  | 'sales'
  | 'community'
  | 'personal_brand';

export type BrandVoice = 'friendly' | 'luxury' | 'witty' | 'educational' | 'bold';

export type ContentFormat = 'Reel' | 'Carousel' | 'Static' | 'Story' | 'Live';

export type FunnelStage = 'Awareness' | 'Consideration' | 'Conversion' | 'Retention';

export type EntryStatus = 'Idea' | 'Scripted' | 'Designed' | 'Scheduled' | 'Posted';

export type CalendarLanguage = 'English' | 'Hindi' | 'Hinglish';

export type AppSection =
  | 'dashboard'
  | 'audit'
  | 'calendar'
  | 'planner'
  | 'ideas'
  | 'settings';

export interface AccountSetup {
  handle: string;
  accountType: AccountType;
  niche: string;
  customNiche: string;
  location: string;
  targetAudience: {
    ageRange: string;
    gender: string;
    interests: string;
  };
  primaryGoal: PrimaryGoal;
  productsOrServices: string;
  brandVoice: BrandVoice;
  competitors: string[];
  postingCapacity: {
    postsPerWeek: number;
    reelsPerWeek: number;
    storiesPerDay: number;
  };
  contentResources: {
    shootsVideo: boolean;
    hasDesigner: boolean;
    usesAiTools: boolean;
  };
}

export interface PostPerformance {
  id: string;
  type: ContentFormat;
  captionSnippet: string;
  likes: number;
  comments: number;
  saves: number;
  shares: number;
}

export interface UploadedScreenshot {
  id: string;
  name: string;
  category: 'profile' | 'grid' | 'insights';
  mimeType: string;
  dataUrl: string;
}

export interface ScreenshotAnalysis {
  extractedMetricsNote: string;
  visualConsistencyScore: number;
  visualCritique: string;
  gridObservations: string[];
  profileObservations: string[];
  suggestedMetrics?: Partial<{
    followers: number;
    following: number;
    totalPosts: number;
    reach: number;
    impressions: number;
    profileVisits: number;
    websiteClicks: number;
    followerGrowth: number;
    bioText: string;
  }>;
}

export interface DataInput {
  profileMetrics: {
    followers: number;
    following: number;
    totalPosts: number;
    bioText: string;
    linkInBio: string;
    highlightsCount: number;
    profilePhotoStyle: string;
  };
  last30Days: {
    avgLikes: number;
    avgComments: number;
    avgSaves: number;
    avgShares: number;
    reach: number;
    impressions: number;
    profileVisits: number;
    websiteClicks: number;
    followerGrowth: number;
  };
  contentMix: {
    reelsPct: number;
    carouselsPct: number;
    staticPct: number;
    storiesPct: number;
  };
  topPosts: PostPerformance[];
  bottomPosts: PostPerformance[];
  screenshots: UploadedScreenshot[];
  screenshotAnalysis?: ScreenshotAnalysis;
}

export interface ActionItem {
  title: string;
  description: string;
  impact: 'High' | 'Medium' | 'Low';
  effort: 'Low' | 'Medium' | 'High';
}

export interface ContentPillar {
  id: string;
  name: string;
  description: string;
  exampleTopics: string[];
  recommendedFormats: ContentFormat[];
  percentageShare: number;
  color: string;
}

export interface AuditReport {
  generatedAt: string;
  overallScore: number;
  executiveSummary: string;
  assumptions: string[];
  subScores: {
    profileOptimization: number;
    contentQuality: number;
    consistency: number;
    engagement: number;
    growth: number;
    discoverability: number;
    conversion: number;
  };
  profileAudit: {
    bioClarity: string;
    keywordsFeedback: string;
    ctaFeedback: string;
    linkInBioFeedback: string;
    highlightsFeedback: string;
    usernameNameSeo: string;
    rewrittenBios: Array<{
      style: string;
      bio: string;
      rationale: string;
    }>;
  };
  contentAudit: {
    formatMixAnalysis: string;
    bestPerformingThemes: string[];
    worstPerformingThemes: string[];
    hookQuality: string;
    captionQuality: string;
    visualConsistency: string;
  };
  engagementAnalysis: {
    engagementRateByFollowers: number;
    engagementRateByReach: number;
    nicheBenchmarkFollowers: number;
    nicheBenchmarkReach: number;
    saveRatio: number;
    shareRatio: number;
    interpretation: string;
  };
  hashtagSeoAudit: {
    keywordSeoReview: string;
    altTextAdvice: string;
    hashtagSets: Array<{
      tier: 'Niche' | 'Medium' | 'Broad';
      tags: string[];
      usageTip: string;
    }>;
  };
  competitorGapAnalysis: {
    disclaimer: string;
    rows: Array<{
      handle: string;
      isUser?: boolean;
      postingFrequencyEstimate: string;
      primaryFormats: string;
      coreThemes: string;
      brandTone: string;
      keyGapOrAdvantage: string;
    }>;
  };
  swot: {
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
  };
  actionPlan: {
    quickWins: ActionItem[];
    thirtyDayFixes: ActionItem[];
    ninetyDayStrategy: ActionItem[];
  };
  contentPillars: ContentPillar[];
  postingTimeHeatmap: Array<{
    day: string;
    slots: Array<{
      window: string;
      score: number;
      reason: string;
    }>;
  }>;
  bestTimesSummary: Array<{
    dayOrWindow: string;
    time: string;
    reason: string;
  }>;
}

export interface CalendarConfig {
  duration: 7 | 14 | 30 | 90;
  startDate: string;
  postsPerWeek: number;
  formatSplit: {
    reel: number;
    carousel: number;
    static: number;
    story: number;
    live: number;
  };
  pillarWeights: Record<string, number>;
  festivalsAndEvents: string[];
  campaignTheme: string;
  language: CalendarLanguage;
}

export interface StoryIdea {
  type: 'Poll' | 'Quiz' | 'Q&A' | 'BTS';
  prompt: string;
}

export interface CalendarEntry {
  id: string;
  date: string;
  dayOfWeek: string;
  suggestedTime: string;
  timeReason: string;
  pillar: string;
  format: ContentFormat;
  funnelStage: FunnelStage;
  title: string;
  hook: string;
  talkingPointsOrSlides: string[];
  reelScriptOrShotList: string;
  onScreenText: string;
  audioDirection: string;
  fullCaption: string;
  cta: string;
  hashtags: string[];
  altText: string;
  creativeBrief: string;
  storyIdeas: StoryIdea[];
  goalKpi: string;
  status: EntryStatus;
}

export interface IdeaItem {
  id: string;
  pillar: string;
  format: ContentFormat;
  title: string;
  hook: string;
  funnelStage: FunnelStage;
  goalKpi: string;
  notes: string;
}

export interface SavedHashtagGroup {
  id: string;
  name: string;
  tier: 'Niche' | 'Medium' | 'Broad' | 'Mixed';
  tags: string[];
  notes: string;
}

export interface SavedCaptionTemplate {
  id: string;
  title: string;
  pillar: string;
  tone: string;
  caption: string;
  cta: string;
}

export interface MonthlySnapshot {
  id: string;
  monthLabel: string;
  recordedAt: string;
  followers: number;
  reach: number;
  engagementRateFollowers: number;
  engagementRateReach: number;
  avgSaves: number;
  avgShares: number;
  websiteClicks: number;
  followerGrowth: number;
  aiComparisonSummary?: string;
}

export interface ProjectProfile {
  id: string;
  name: string;
  updatedAt: string;
  currentWizardStep: 1 | 2 | 3 | 4 | 5 | 6;
  accountSetup: AccountSetup;
  dataInput: DataInput;
  auditReport: AuditReport | null;
  calendarConfig: CalendarConfig;
  calendarEntries: CalendarEntry[];
  ideasBank: IdeaItem[];
  hashtagGroups: SavedHashtagGroup[];
  captionLibrary: SavedCaptionTemplate[];
  monthlySnapshots: MonthlySnapshot[];
}
