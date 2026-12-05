import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  Copy,
  FileDown,
  ArrowRight,
  Sparkles,
  BookmarkPlus,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { AuditReport, DataInput, SavedHashtagGroup } from '../../types/instagram';
import { exportElementOrAuditPDF } from '../../utils/exportUtils';
import { MetricTooltip } from '../ui/CommonUI';
import { AnimatedCounter, CinematicCard } from '../ui/CinematicMotion';

function HealthScoreGauge({ score }: { score: number }) {
  const [replay, setReplay] = useState(0);
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const label =
    clamped >= 80
      ? 'Strong Momentum'
      : clamped >= 65
      ? 'Solid Foundation'
      : clamped >= 45
      ? 'Needs Optimization'
      : 'Critical Rebuild';

  return (
    <button
      type="button"
      onClick={() => setReplay((r) => r + 1)}
      title="Click to replay score reveal"
      className="group flex flex-col items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded-2xl p-2 active:scale-95 transition-transform"
    >
      <div className="relative w-40 h-40 flex items-center justify-center">
        <motion.div
          key={`glow-${replay}`}
          initial={{ opacity: 0.55, scale: 0.75 }}
          animate={{ opacity: 0.16, scale: 1.08 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-2 rounded-full ig-gradient-bg blur-xl pointer-events-none"
          aria-hidden="true"
        />
        <svg className="w-40 h-40 -rotate-90 relative z-10" viewBox="0 0 140 140" aria-hidden="true">
          <defs>
            <linearGradient id="igGaugeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#C13584" />
              <stop offset="55%" stopColor="#E1306C" />
              <stop offset="100%" stopColor="#F56040" />
            </linearGradient>
          </defs>
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="12"
            className="text-slate-100 dark:text-slate-800"
          />
          <motion.circle
            key={`arc-${replay}`}
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="url(#igGaugeGrad)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
          />
        </svg>
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center text-center">
          <span className="text-4xl font-extrabold font-display text-slate-900 dark:text-white tabular-nums">
            <AnimatedCounter value={clamped} replayTrigger={replay} />
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">/ 100</span>
        </div>
      </div>
      <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mt-2">{label}</p>
      <span className="text-[10px] text-slate-400 group-hover:text-rose-500 transition-colors">
        Click ring to replay
      </span>
    </button>
  );
}

export function AuditReportView({
  report,
  handle,
  dataInput,
  onCopy,
  onSaveHashtagGroup,
  onGoToCalendar,
  onRegenerateAudit,
  isAuditing,
}: {
  report: AuditReport | null;
  handle: string;
  dataInput: DataInput;
  onCopy: (text: string, label: string) => void;
  onSaveHashtagGroup: (group: Omit<SavedHashtagGroup, 'id'>) => void;
  onGoToCalendar: () => void;
  onRegenerateAudit: () => void;
  isAuditing: boolean;
}) {
  const reportRef = useRef<HTMLDivElement>(null);

  if (!report) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-4">
        <Sparkles className="w-8 h-8 mx-auto text-rose-500" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          No Audit Report Generated Yet
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Complete Step 1 (Account Setup) and Step 2 (Data Input), then run Gemini AI to inspect your scores, rewritten bios, SWOT, and content pillars.
        </p>
        <button
          type="button"
          onClick={onRegenerateAudit}
          disabled={isAuditing}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl ig-gradient-bg text-white text-sm font-semibold"
        >
          <Sparkles className="w-4 h-4" />
          Generate Audit Now
        </button>
      </div>
    );
  }

  const radarData = [
    { metric: 'Profile SEO', score: report.subScores.profileOptimization },
    { metric: 'Content', score: report.subScores.contentQuality },
    { metric: 'Consistency', score: report.subScores.consistency },
    { metric: 'Engagement', score: report.subScores.engagement },
    { metric: 'Growth', score: report.subScores.growth },
    { metric: 'Discovery', score: report.subScores.discoverability },
    { metric: 'Conversion', score: report.subScores.conversion },
  ];

  const formatMixData = [
    { name: 'Reels', Current: dataInput.contentMix.reelsPct },
    { name: 'Carousels', Current: dataInput.contentMix.carouselsPct },
    { name: 'Static', Current: dataInput.contentMix.staticPct },
    { name: 'Stories', Current: dataInput.contentMix.storiesPct },
  ];

  const engagementBenchData = [
    {
      name: 'ER (Followers %)',
      Account: report.engagementAnalysis.engagementRateByFollowers,
      Benchmark: report.engagementAnalysis.nicheBenchmarkFollowers,
    },
    {
      name: 'ER (Reach %)',
      Account: report.engagementAnalysis.engagementRateByReach,
      Benchmark: report.engagementAnalysis.nicheBenchmarkReach,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 no-print">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            AI Account Audit Report — @{handle || 'account'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Generated {new Date(report.generatedAt).toLocaleDateString()} · Review insights below and build your calendar
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportElementOrAuditPDF(reportRef.current, report, handle)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <FileDown className="w-3.5 h-3.5" />
            Export Audit PDF
          </button>
          <button
            type="button"
            onClick={onRegenerateAudit}
            disabled={isAuditing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {isAuditing ? 'Refreshing...' : 'Re-Run Audit'}
          </button>
          <button
            type="button"
            onClick={onGoToCalendar}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl ig-gradient-bg text-white hover:opacity-95 btn-cinematic"
          >
            Build Content Calendar
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div ref={reportRef} className="space-y-6">
        {/* 1. Overall Health Score + Sub-Scores + Radar Chart */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-3 flex flex-col items-center border-b lg:border-b-0 lg:border-r border-slate-100 dark:border-slate-800 pb-6 lg:pb-0 lg:pr-6">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Overall Account Health
              </span>
              <HealthScoreGauge score={report.overallScore} />
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                  Executive Summary
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {report.executiveSummary}
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                {[
                  ['Profile', report.subScores.profileOptimization],
                  ['Content', report.subScores.contentQuality],
                  ['Consistency', report.subScores.consistency],
                  ['Engagement', report.subScores.engagement],
                  ['Growth', report.subScores.growth],
                  ['Discovery', report.subScores.discoverability],
                  ['Conversion', report.subScores.conversion],
                ].map(([lbl, val]) => (
                  <div key={String(lbl)}>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{lbl}</p>
                    <p className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                      {val}
                      <span className="text-xs font-normal text-slate-400">/100</span>
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData} outerRadius="72%">
                  <PolarGrid stroke="#cbd5e1" strokeOpacity={0.35} />
                  <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar
                    name="Score"
                    dataKey="score"
                    stroke="#E1306C"
                    fill="#E1306C"
                    fillOpacity={0.22}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {report.assumptions.length > 0 && (
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Key Assumptions:{' '}
              </span>
              {report.assumptions.join(' · ')}
            </div>
          )}
        </section>

        {/* 2. Profile Audit + 3 Rewritten Bio Options */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            02. Profile & Bio SEO Audit
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            {[
              ['Bio Clarity', report.profileAudit.bioClarity],
              ['Searchable Keywords', report.profileAudit.keywordsFeedback],
              ['Name Field & Handle SEO', report.profileAudit.usernameNameSeo],
              ['Call-to-Action (CTA)', report.profileAudit.ctaFeedback],
              ['Link-in-Bio Funnel', report.profileAudit.linkInBioFeedback],
              ['Highlights Structure', report.profileAudit.highlightsFeedback],
            ].map(([title, body]) => (
              <div
                key={String(title)}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800"
              >
                <p className="text-xs font-bold text-slate-900 dark:text-white mb-1">{title}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{body}</p>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-3">
              3 Ready-to-Use Rewritten Bio Options
            </h4>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {report.profileAudit.rewrittenBios.map((opt, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                        Option {idx + 1} · {opt.style}
                      </span>
                      <button
                        type="button"
                        onClick={() => onCopy(opt.bio, `Bio Option ${idx + 1}`)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Copy
                      </button>
                    </div>
                    <pre className="whitespace-pre-wrap font-sans text-xs text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800/70 p-3 rounded-lg">
                      {opt.bio}
                    </pre>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{opt.rationale}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3 & 4. Content Audit & Engagement Analysis with Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              03. Content Format & Theme Audit
            </h3>

            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={formatMixData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" strokeOpacity={0.25} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis unit="%" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip />
                  <Bar dataKey="Current" fill="#E1306C" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {report.contentAudit.formatMixAnalysis}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/50">
                <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300 mb-1.5">
                  Top Performing Themes
                </p>
                <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                  {report.contentAudit.bestPerformingThemes.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
              <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/50">
                <p className="text-xs font-bold text-amber-800 dark:text-amber-300 mb-1.5">
                  Underperforming Themes
                </p>
                <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                  {report.contentAudit.worstPerformingThemes.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
              <p>
                <strong className="text-slate-900 dark:text-white">Hook Quality: </strong>
                {report.contentAudit.hookQuality}
              </p>
              <p>
                <strong className="text-slate-900 dark:text-white">Caption Quality: </strong>
                {report.contentAudit.captionQuality}
              </p>
              <p>
                <strong className="text-slate-900 dark:text-white">Visual Consistency: </strong>
                {report.contentAudit.visualConsistency}
              </p>
            </div>
          </section>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              04. Engagement & Signal Benchmarks
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  ER (Followers)
                  <MetricTooltip
                    label="Engagement Rate by Followers"
                    description="(Avg Likes + Comments + Saves + Shares) / Followers × 100"
                  />
                </p>
                <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {report.engagementAnalysis.engagementRateByFollowers.toFixed(2)}%
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  ER (Reach)
                  <MetricTooltip
                    label="Engagement Rate by Reach"
                    description="Measures how strongly viewers who actually saw your post interacted with it."
                  />
                </p>
                <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {report.engagementAnalysis.engagementRateByReach.toFixed(2)}%
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Save Ratio</p>
                <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {report.engagementAnalysis.saveRatio.toFixed(1)}%
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Share Ratio</p>
                <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {report.engagementAnalysis.shareRatio.toFixed(1)}%
                </p>
              </div>
            </div>

            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={engagementBenchData}
                  margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" strokeOpacity={0.25} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis unit="%" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip />
                  <Bar dataKey="Account" fill="#E1306C" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Benchmark" fill="#94a3b8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {report.engagementAnalysis.interpretation}
            </p>
          </section>
        </div>

        {/* 5. Hashtag & SEO Audit */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            05. Instagram SEO & Hashtag Architecture
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600 dark:text-slate-300">
            <p>
              <strong className="text-slate-900 dark:text-white">Keyword SEO Review: </strong>
              {report.hashtagSeoAudit.keywordSeoReview}
            </p>
            <p>
              <strong className="text-slate-900 dark:text-white">Alt Text Best Practice: </strong>
              {report.hashtagSeoAudit.altTextAdvice}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-2">
            {report.hashtagSeoAudit.hashtagSets.map((set, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {set.tier} Set · {set.tags.length} tags
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onCopy(set.tags.join(' '), `${set.tier} Hashtags`)}
                        className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1"
                      >
                        <Copy className="w-3 h-3" />
                        Copy
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onSaveHashtagGroup({
                            name: `${set.tier} Audit Set (@${handle})`,
                            tier: set.tier,
                            tags: set.tags,
                            notes: set.usageTip,
                          })
                        }
                        className="text-xs text-rose-600 dark:text-rose-400 hover:underline inline-flex items-center gap-1"
                      >
                        <BookmarkPlus className="w-3 h-3" />
                        Save
                      </button>
                    </div>
                  </div>
                  <p className="text-xs font-mono text-slate-700 dark:text-slate-300 leading-relaxed break-words">
                    {set.tags.join(' ')}
                  </p>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{set.usageTip}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 6. Competitor Gap Analysis */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              06. Competitor Gap Analysis
            </h3>
            <span className="inline-flex items-center gap-1.5 text-[11px] text-amber-700 dark:text-amber-300">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              Strategic Estimates Only (Not Scraped Data)
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {report.competitorGapAnalysis.disclaimer}
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-semibold">Account</th>
                  <th className="py-2.5 px-3 font-semibold">Frequency (Est.)</th>
                  <th className="py-2.5 px-3 font-semibold">Primary Formats</th>
                  <th className="py-2.5 px-3 font-semibold">Core Themes</th>
                  <th className="py-2.5 px-3 font-semibold">Brand Tone</th>
                  <th className="py-2.5 pl-3 font-semibold">Key Gap / Opportunity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {report.competitorGapAnalysis.rows.map((row, idx) => (
                  <tr
                    key={idx}
                    className={
                      row.isUser
                        ? 'bg-rose-50/50 dark:bg-rose-950/20 font-medium'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }
                  >
                    <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                      {row.handle} {row.isUser ? '(You)' : ''}
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                      {row.postingFrequencyEstimate}
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                      {row.primaryFormats}
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                      {row.coreThemes}
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                      {row.brandTone}
                    </td>
                    <td className="py-3 pl-3 text-slate-700 dark:text-slate-200">
                      {row.keyGapOrAdvantage}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 7. SWOT Analysis */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">07. SWOT Matrix</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { title: 'Strengths', items: report.swot.strengths, tone: 'text-emerald-700 dark:text-emerald-300' },
              { title: 'Weaknesses', items: report.swot.weaknesses, tone: 'text-amber-700 dark:text-amber-300' },
              { title: 'Opportunities', items: report.swot.opportunities, tone: 'text-sky-700 dark:text-sky-300' },
              { title: 'Threats', items: report.swot.threats, tone: 'text-rose-700 dark:text-rose-300' },
            ].map((quad, qIdx) => (
              <CinematicCard
                key={quad.title}
                delay={qIdx * 0.05}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40"
              >
                <h4 className={`text-xs font-bold mb-2 ${quad.tone}`}>{quad.title}</h4>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                  {quad.items.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </CinematicCard>
            ))}
          </div>
        </section>

        {/* 8. Prioritized Action Plan */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            08. Prioritized Action Plan
          </h3>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {[
              { title: 'Quick Wins (This Week)', items: report.actionPlan.quickWins },
              { title: '30-Day Structural Fixes', items: report.actionPlan.thirtyDayFixes },
              { title: '90-Day Growth Strategy', items: report.actionPlan.ninetyDayStrategy },
            ].map((col) => (
              <div key={col.title} className="space-y-3">
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 pb-2 border-b border-slate-100 dark:border-slate-800">
                  {col.title}
                </h4>
                <div className="space-y-3">
                  {col.items.map((act, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5"
                    >
                      <p className="text-xs font-bold text-slate-900 dark:text-white">{act.title}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {act.description}
                      </p>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 pt-1">
                        Impact: {act.impact} · Effort: {act.effort}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 9. Recommended Content Pillars + Posting-Time Heatmap */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              09. Recommended Content Pillars & Best Times to Post
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              These pillars automatically populate your Content Calendar Generator and Ideas Bank.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {report.contentPillars.map((pillar, pIdx) => (
              <CinematicCard
                key={pillar.id}
                delay={pIdx * 0.05}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: pillar.color }}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-mono font-bold tabular-nums text-slate-700 dark:text-slate-200">
                      {pillar.percentageShare}% share
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">{pillar.name}</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{pillar.description}</p>
                  <ul className="space-y-1 text-[11px] text-slate-500 dark:text-slate-400 list-disc pl-4">
                    {pillar.exampleTopics.map((topic, i) => (
                      <li key={i}>{topic}</li>
                    ))}
                  </ul>
                </div>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                  Formats: {pillar.recommendedFormats.join(' · ')}
                </p>
              </CinematicCard>
            ))}
          </div>

          {/* Posting-Time Heatmap */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7">
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-3">
                Suggested Posting-Time Heatmap (Activity Score 0–100)
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="text-slate-500 dark:text-slate-400">
                      <th className="py-1.5 pr-2 text-left font-medium">Day</th>
                      {(report.postingTimeHeatmap[0]?.slots || []).map((s, idx) => (
                        <th key={idx} className="py-1.5 px-1.5 text-center font-medium">
                          {s.window}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {report.postingTimeHeatmap.map((row) => (
                      <tr key={row.day}>
                        <td className="py-2 pr-2 font-semibold text-slate-700 dark:text-slate-200">
                          {row.day}
                        </td>
                        {row.slots.map((slot, idx) => {
                          const intensity =
                            slot.score >= 85
                              ? 'bg-rose-600 text-white'
                              : slot.score >= 75
                              ? 'bg-rose-400/80 text-white'
                              : slot.score >= 65
                              ? 'bg-rose-200 dark:bg-rose-900/60 text-slate-900 dark:text-rose-100'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400';
                          return (
                            <td key={idx} className="p-1">
                              <div
                                title={slot.reason}
                                className={`rounded-lg py-1.5 px-2 text-center font-mono tabular-nums font-semibold ${intensity}`}
                              >
                                {slot.score}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-2.5">
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-rose-500" />
                Best Times to Post (Recommended)
              </h4>
              {report.bestTimesSummary.map((bt, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800"
                >
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {bt.dayOrWindow} · <span className="font-mono">{bt.time}</span>
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                    {bt.reason}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
