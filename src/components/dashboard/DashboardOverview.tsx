import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  CalendarDays,
  TrendingUp,
  Plus,
  Loader2,
  Clock,
} from 'lucide-react';
import {
  AppSection,
  MonthlySnapshot,
  ProjectProfile,
} from '../../types/instagram';
import { compareMonthlySnapshotsWithGemini } from '../../services/gemini';
import { ErrorAlert } from '../ui/CommonUI';
import {
  AnimatedCounter,
  CinematicCard,
  CinematicHeroSpotlight,
} from '../ui/CinematicMotion';

function TrendDelta({ current, previous, suffix = '' }: { current: number; previous?: number; suffix?: string }) {
  if (previous === undefined || previous === 0) return null;
  const diff = current - previous;
  const pct = ((diff / Math.abs(previous)) * 100).toFixed(1);
  const up = diff >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-xs font-mono tabular-nums font-medium ${
        up ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
      }`}
    >
      {up ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
      {up ? '+' : ''}
      {pct}%{suffix}
    </span>
  );
}

export function DashboardOverview({
  project,
  onNavigate,
  onSelectWizardStep,
  onAddMonthlySnapshot,
}: {
  project: ProjectProfile;
  onNavigate: (sec: AppSection) => void;
  onSelectWizardStep: (step: 1 | 2 | 3 | 4 | 5 | 6) => void;
  onAddMonthlySnapshot: (snap: MonthlySnapshot) => void;
}) {
  const [showLogModal, setShowLogModal] = useState(false);
  const [kpiReplay, setKpiReplay] = useState<Record<string, number>>({});
  const [monthLabel, setMonthLabel] = useState('Next Month Check-In');
  const [followers, setFollowers] = useState(project.dataInput.profileMetrics.followers);
  const [reach, setReach] = useState(project.dataInput.last30Days.reach);
  const [erFollowers, setErFollowers] = useState(
    project.auditReport?.engagementAnalysis.engagementRateByFollowers ?? 2.5
  );
  const [erReach, setErReach] = useState(
    project.auditReport?.engagementAnalysis.engagementRateByReach ?? 6.5
  );
  const [avgSaves, setAvgSaves] = useState(project.dataInput.last30Days.avgSaves);
  const [avgShares, setAvgShares] = useState(project.dataInput.last30Days.avgShares);
  const [websiteClicks, setWebsiteClicks] = useState(project.dataInput.last30Days.websiteClicks);
  const [followerGrowth, setFollowerGrowth] = useState(
    project.dataInput.last30Days.followerGrowth
  );
  const [comparing, setComparing] = useState(false);
  const [compareErr, setCompareErr] = useState('');

  const snapshots = project.monthlySnapshots;
  const latest = snapshots[snapshots.length - 1];
  const prev = snapshots.length >= 2 ? snapshots[snapshots.length - 2] : undefined;

  const triggerKpi = (key: string) => {
    setKpiReplay((r) => ({ ...r, [key]: (r[key] || 0) + 1 }));
  };

  const handleLogMonthlyReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setComparing(true);
    setCompareErr('');

    const newSnap: MonthlySnapshot = {
      id: `snap-${Date.now()}`,
      monthLabel: monthLabel.trim() || 'Monthly Check-In',
      recordedAt: new Date().toISOString().slice(0, 10),
      followers,
      reach,
      engagementRateFollowers: erFollowers,
      engagementRateReach: erReach,
      avgSaves,
      avgShares,
      websiteClicks,
      followerGrowth,
    };

    try {
      if (latest) {
        const summary = await compareMonthlySnapshotsWithGemini({
          accountSetup: project.accountSetup,
          previousSnapshot: latest,
          newSnapshot: newSnap,
        });
        newSnap.aiComparisonSummary = summary;
      }
      onAddMonthlySnapshot(newSnap);
      setShowLogModal(false);
    } catch (err: any) {
      setCompareErr(err?.message || 'Comparison failed, saving numbers without AI summary.');
      onAddMonthlySnapshot(newSnap);
      setShowLogModal(false);
    } finally {
      setComparing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Cinematic Interactive Hero Summary Row */}
      <CinematicHeroSpotlight className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
              @{project.accountSetup.handle || 'setup-required'} · {project.accountSetup.accountType} ·{' '}
              {project.accountSetup.customNiche || project.accountSetup.niche}
            </p>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white text-balance">
              Instagram Strategy & Content Command Center
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {project.auditReport
                ? project.auditReport.executiveSummary
                : 'Run your privacy-first Instagram audit to unlock health scores, rewritten bios, content pillars, and an interactive content calendar.'}
            </p>
          </div>

          <div
            className="flex flex-wrap gap-2.5 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                onSelectWizardStep(project.auditReport ? 3 : 1);
                onNavigate('audit');
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl ig-gradient-bg text-white hover:opacity-95 btn-cinematic"
            >
              <Sparkles className="w-4 h-4" />
              {project.auditReport ? 'View Audit Report' : 'Start Account Audit'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 hover:bg-slate-50 dark:hover:bg-slate-800 btn-cinematic"
            >
              <CalendarDays className="w-4 h-4" />
              Generate Calendar
            </button>
          </div>
        </div>
      </CinematicHeroSpotlight>

      {/* Interactive Clickable KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <CinematicCard
          delay={0.02}
          onClick={() => triggerKpi('health')}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4"
        >
          <p className="text-xs text-slate-500 dark:text-slate-400">Health Score</p>
          <p className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
            {project.auditReport ? (
              <>
                <AnimatedCounter
                  value={project.auditReport.overallScore}
                  replayTrigger={kpiReplay['health'] || 0}
                />
                /100
              </>
            ) : (
              '—'
            )}
          </p>
        </CinematicCard>

        <CinematicCard
          delay={0.06}
          onClick={() => triggerKpi('followers')}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4"
        >
          <p className="text-xs text-slate-500 dark:text-slate-400">Followers</p>
          <div className="flex items-baseline justify-between gap-2 mt-1">
            <p className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
              <AnimatedCounter
                value={project.dataInput.profileMetrics.followers}
                replayTrigger={kpiReplay['followers'] || 0}
              />
            </p>
            {latest && prev && <TrendDelta current={latest.followers} previous={prev.followers} />}
          </div>
        </CinematicCard>

        <CinematicCard
          delay={0.1}
          onClick={() => triggerKpi('reach')}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4"
        >
          <p className="text-xs text-slate-500 dark:text-slate-400">30d Reach</p>
          <div className="flex items-baseline justify-between gap-2 mt-1">
            <p className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
              <AnimatedCounter
                value={project.dataInput.last30Days.reach}
                replayTrigger={kpiReplay['reach'] || 0}
              />
            </p>
            {latest && prev && <TrendDelta current={latest.reach} previous={prev.reach} />}
          </div>
        </CinematicCard>

        <CinematicCard
          delay={0.14}
          onClick={() => triggerKpi('saves')}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4"
        >
          <p className="text-xs text-slate-500 dark:text-slate-400">Avg Saves / Post</p>
          <div className="flex items-baseline justify-between gap-2 mt-1">
            <p className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
              <AnimatedCounter
                value={project.dataInput.last30Days.avgSaves}
                replayTrigger={kpiReplay['saves'] || 0}
              />
            </p>
            {latest && prev && <TrendDelta current={latest.avgSaves} previous={prev.avgSaves} />}
          </div>
        </CinematicCard>

        <CinematicCard
          delay={0.18}
          onClick={() => onNavigate('planner')}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 col-span-2 lg:col-span-1"
        >
          <p className="text-xs text-slate-500 dark:text-slate-400">Planned Posts</p>
          <p className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
            <AnimatedCounter value={project.calendarEntries.length} />
          </p>
        </CinematicCard>
      </div>

      {/* Monthly Report Template & Best Times */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-rose-500" />
                Monthly Report Tracker & Audit Comparison
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Log monthly Insights numbers to track month-over-month deltas and get Gemini strategy adjustments.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowLogModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl ig-gradient-bg text-white whitespace-nowrap shrink-0 btn-cinematic"
            >
              <Plus className="w-3.5 h-3.5" />
              Log Monthly Metrics
            </button>
          </div>

          {compareErr && <ErrorAlert message={compareErr} onDismiss={() => setCompareErr('')} />}

          {snapshots.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">
              No monthly snapshots logged yet. Click "Log Monthly Metrics" to start tracking trends.
            </p>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 pr-3 font-semibold">Period</th>
                      <th className="py-2.5 px-2 font-semibold text-right">Followers</th>
                      <th className="py-2.5 px-2 font-semibold text-right">30d Reach</th>
                      <th className="py-2.5 px-2 font-semibold text-right">ER (Reach)</th>
                      <th className="py-2.5 px-2 font-semibold text-right">Avg Saves</th>
                      <th className="py-2.5 px-2 font-semibold text-right">Avg Shares</th>
                      <th className="py-2.5 pl-2 font-semibold text-right">Link Clicks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {snapshots.map((snap, idx) => {
                      const prevSnap = idx > 0 ? snapshots[idx - 1] : undefined;
                      return (
                        <tr key={snap.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                            {snap.monthLabel}
                            <span className="block text-[11px] font-normal text-slate-400 font-mono">
                              {snap.recordedAt}
                            </span>
                          </td>
                          <td className="py-3 px-2 text-right font-mono tabular-nums">
                            <div>{snap.followers.toLocaleString()}</div>
                            <TrendDelta current={snap.followers} previous={prevSnap?.followers} />
                          </td>
                          <td className="py-3 px-2 text-right font-mono tabular-nums">
                            <div>{snap.reach.toLocaleString()}</div>
                            <TrendDelta current={snap.reach} previous={prevSnap?.reach} />
                          </td>
                          <td className="py-3 px-2 text-right font-mono tabular-nums">
                            <div>{snap.engagementRateReach.toFixed(2)}%</div>
                            <TrendDelta
                              current={snap.engagementRateReach}
                              previous={prevSnap?.engagementRateReach}
                            />
                          </td>
                          <td className="py-3 px-2 text-right font-mono tabular-nums">
                            <div>{snap.avgSaves}</div>
                            <TrendDelta current={snap.avgSaves} previous={prevSnap?.avgSaves} />
                          </td>
                          <td className="py-3 px-2 text-right font-mono tabular-nums">
                            <div>{snap.avgShares}</div>
                            <TrendDelta current={snap.avgShares} previous={prevSnap?.avgShares} />
                          </td>
                          <td className="py-3 pl-2 text-right font-mono tabular-nums">
                            <div>{snap.websiteClicks}</div>
                            <TrendDelta
                              current={snap.websiteClicks}
                              previous={prevSnap?.websiteClicks}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {latest?.aiComparisonSummary && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                  <p className="font-bold text-slate-900 dark:text-white mb-1">
                    Latest Month-over-Month AI Takeaway
                  </p>
                  <p className="whitespace-pre-line">{latest.aiComparisonSummary}</p>
                </div>
              )}
            </>
          )}
        </section>

        <section className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-rose-500" />
            Best Times to Post
          </h3>
          {project.auditReport?.bestTimesSummary ? (
            <div className="space-y-2.5">
              {project.auditReport.bestTimesSummary.map((bt, idx) => (
                <CinematicCard
                  key={idx}
                  delay={idx * 0.05}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800"
                >
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {bt.dayOrWindow} · <span className="font-mono">{bt.time}</span>
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                    {bt.reason}
                  </p>
                </CinematicCard>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Run your Audit Report to get tailored posting time recommendations for your audience.
            </p>
          )}
        </section>
      </div>

      {/* Log Monthly Metrics Modal */}
      <AnimatePresence>
        {showLogModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Log Monthly Metrics"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              onSubmit={handleLogMonthlyReport}
              className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-xl"
            >
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Log Monthly Metrics & Compare with Gemini
              </h3>
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Month / Period Label
                </label>
                <input
                  type="text"
                  required
                  value={monthLabel}
                  onChange={(e) => setMonthLabel(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    { label: 'Followers', value: followers, set: setFollowers },
                    { label: '30d Reach', value: reach, set: setReach },
                    { label: 'ER % (Followers)', value: erFollowers, set: setErFollowers },
                    { label: 'ER % (Reach)', value: erReach, set: setErReach },
                    { label: 'Avg Saves', value: avgSaves, set: setAvgSaves },
                    { label: 'Avg Shares', value: avgShares, set: setAvgShares },
                    { label: 'Website Clicks', value: websiteClicks, set: setWebsiteClicks },
                    { label: 'Net Follower Growth', value: followerGrowth, set: setFollowerGrowth },
                  ] as const
                ).map((field) => (
                  <div key={field.label}>
                    <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                      {field.label}
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={field.value}
                      onChange={(e) => field.set(Number(e.target.value) || 0)}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs tabular-nums"
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  className="px-4 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={comparing}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl ig-gradient-bg text-white disabled:opacity-50 btn-cinematic"
                >
                  {comparing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Comparing...
                    </>
                  ) : (
                    'Save & Compare'
                  )}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
