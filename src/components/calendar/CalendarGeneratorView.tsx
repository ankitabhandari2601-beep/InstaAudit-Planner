import React, { useState } from 'react';
import { CalendarDays, Sparkles, Plus, X, Loader2, ArrowRight } from 'lucide-react';
import {
  AccountSetup,
  AuditReport,
  CalendarConfig,
  CalendarLanguage,
} from '../../types/instagram';
import { suggestEventsWithGemini } from '../../services/gemini';
import { ErrorAlert } from '../ui/CommonUI';

export function CalendarGeneratorView({
  accountSetup,
  auditReport,
  config,
  onChange,
  onGenerate,
  isGenerating,
  progress,
  error,
  existingCount,
  onOpenPlanner,
}: {
  accountSetup: AccountSetup;
  auditReport: AuditReport | null;
  config: CalendarConfig;
  onChange: (next: CalendarConfig) => void;
  onGenerate: () => void;
  isGenerating: boolean;
  progress: { completedBatches: number; totalBatches: number; label: string } | null;
  error: string;
  existingCount: number;
  onOpenPlanner: () => void;
}) {
  const [eventInput, setEventInput] = useState('');
  const [suggestingEvents, setSuggestingEvents] = useState(false);
  const [eventErr, setEventErr] = useState('');

  const pillars = auditReport?.contentPillars || [
    { id: 'p-edu', name: 'Education & Value', percentageShare: 35, color: '#E1306C' },
    { id: 'p-bts', name: 'Behind the Scenes', percentageShare: 25, color: '#F56040' },
    { id: 'p-prod', name: 'Product & Offers', percentageShare: 25, color: '#0EA5E9' },
    { id: 'p-proof', name: 'Community & Proof', percentageShare: 15, color: '#10B981' },
  ];

  const handleAutoSuggestEvents = async () => {
    setSuggestingEvents(true);
    setEventErr('');
    try {
      const suggested = await suggestEventsWithGemini(
        config.startDate,
        config.duration,
        accountSetup.location || 'India / Global',
        accountSetup.customNiche || accountSetup.niche
      );
      const merged = Array.from(new Set([...config.festivalsAndEvents, ...suggested]));
      onChange({ ...config, festivalsAndEvents: merged });
    } catch (err: any) {
      setEventErr(err?.message || 'Could not auto-suggest holidays.');
    } finally {
      setSuggestingEvents(false);
    }
  };

  const addCustomEvent = () => {
    const trimmed = eventInput.trim();
    if (!trimmed) return;
    if (!config.festivalsAndEvents.includes(trimmed)) {
      onChange({ ...config, festivalsAndEvents: [...config.festivalsAndEvents, trimmed] });
    }
    setEventInput('');
  };

  const formatTotal =
    config.formatSplit.reel +
    config.formatSplit.carousel +
    config.formatSplit.static +
    config.formatSplit.story +
    config.formatSplit.live;

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Step 4: AI Content Calendar Generator
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Generates complete post briefs, hooks, slide/Reel scripts, captions, alt text, and companion Story prompts in weekly batches.
            </p>
          </div>
          {existingCount > 0 && (
            <button
              type="button"
              onClick={onOpenPlanner}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              View {existingCount} Planned Posts
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {error && <ErrorAlert message={error} />}

        {/* Core Parameters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Duration
            </label>
            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              {([7, 14, 30, 90] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onChange({ ...config, duration: d })}
                  className={`py-1.5 text-xs font-semibold rounded-lg tabular-nums ${
                    config.duration === d
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {d}d
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="cal-start" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Start Date
            </label>
            <input
              id="cal-start"
              type="date"
              value={config.startDate}
              onChange={(e) => onChange({ ...config, startDate: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm tabular-nums"
            />
          </div>

          <div>
            <label htmlFor="cal-freq" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Posts per Week
            </label>
            <input
              id="cal-freq"
              type="number"
              min={1}
              max={14}
              value={config.postsPerWeek}
              onChange={(e) =>
                onChange({ ...config, postsPerWeek: Math.max(1, Number(e.target.value) || 1) })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Content Language
            </label>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              {(['English', 'Hindi', 'Hinglish'] as CalendarLanguage[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => onChange({ ...config, language: lang })}
                  className={`py-1.5 text-xs font-semibold rounded-lg ${
                    config.language === lang
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Campaign Theme */}
        <div>
          <label htmlFor="cal-theme" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Campaign Theme / Focus (Optional)
          </label>
          <input
            id="cal-theme"
            type="text"
            value={config.campaignTheme}
            onChange={(e) => onChange({ ...config, campaignTheme: e.target.value })}
            placeholder="e.g. Monsoon Skin Reset, New Product Launch, Q4 Holiday Gifting"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm"
          />
        </div>

        {/* Format Split & Pillar Weights */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Format Split (%)
              </span>
              <span
                className={`text-xs font-mono tabular-nums ${
                  formatTotal === 100 ? 'text-emerald-600' : 'text-amber-600'
                }`}
              >
                Total: {formatTotal}%
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {(
                [
                  ['reel', 'Reels'],
                  ['carousel', 'Carousels'],
                  ['static', 'Static'],
                  ['story', 'Stories'],
                  ['live', 'Live'],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    {label}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={config.formatSplit[key]}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        formatSplit: {
                          ...config.formatSplit,
                          [key]: Number(e.target.value) || 0,
                        },
                      })
                    }
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs tabular-nums"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <span className="block text-xs font-bold text-slate-800 dark:text-slate-200">
              Pillar Weights (%)
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              {pillars.map((p) => {
                const weight = config.pillarWeights[p.id] ?? p.percentageShare;
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: p.color }}
                      />
                      <span className="text-xs truncate text-slate-700 dark:text-slate-200">
                        {p.name}
                      </span>
                    </div>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={weight}
                      onChange={(e) =>
                        onChange({
                          ...config,
                          pillarWeights: {
                            ...config.pillarWeights,
                            [p.id]: Number(e.target.value) || 0,
                          },
                        })
                      }
                      className="w-16 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-right tabular-nums"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Festivals / Events / Launches */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Festivals, Launches & Awareness Days to Include
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Auto-suggest relevant Indian & global dates based on your start date and location.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAutoSuggestEvents}
              disabled={suggestingEvents}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
            >
              {suggestingEvents ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-rose-500" />
              )}
              Auto-Suggest Holidays & Events
            </button>
          </div>

          {eventErr && <ErrorAlert message={eventErr} onDismiss={() => setEventErr('')} />}

          <div className="flex gap-2">
            <input
              type="text"
              value={eventInput}
              onChange={(e) => setEventInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCustomEvent();
                }
              }}
              placeholder="Add launch date or festival (e.g. Oct 20 - Festive Gift Launch)"
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-xs"
            />
            <button
              type="button"
              onClick={addCustomEvent}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {config.festivalsAndEvents.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {config.festivalsAndEvents.map((ev) => (
                <div
                  key={ev}
                  className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 text-xs"
                >
                  <span className="truncate">{ev}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...config,
                        festivalsAndEvents: config.festivalsAndEvents.filter((x) => x !== ev),
                      })
                    }
                    aria-label={`Remove ${ev}`}
                    className="ml-2 text-slate-400 hover:text-rose-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Batch Progress Indicator */}
        {isGenerating && progress && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-500" />
                {progress.label}
              </span>
              <span className="font-mono tabular-nums text-slate-500">
                {progress.completedBatches}/{progress.totalBatches} batches
              </span>
            </div>
            <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full ig-gradient-bg transition-all duration-300"
                style={{
                  width: `${Math.max(
                    8,
                    (progress.completedBatches / Math.max(1, progress.totalBatches)) * 100
                  )}%`,
                }}
              />
            </div>
          </div>
        )}

        <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            disabled={isGenerating}
            onClick={onGenerate}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl ig-gradient-bg text-white text-sm font-semibold hover:opacity-95 disabled:opacity-50"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating {config.duration}-Day Calendar...
              </>
            ) : (
              <>
                <CalendarDays className="w-4 h-4" />
                Generate {config.duration}-Day Calendar with Gemini
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
