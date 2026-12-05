import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Sparkles,
  Copy,
  Trash2,
  Loader2,
  BookmarkPlus,
  Wand2,
  RefreshCw,
} from 'lucide-react';
import {
  AccountSetup,
  CalendarEntry,
  CalendarLanguage,
  ContentFormat,
  EntryStatus,
  FunnelStage,
  SavedCaptionTemplate,
} from '../../types/instagram';
import { runEntryActionWithGemini } from '../../services/gemini';
import { ErrorAlert } from '../ui/CommonUI';

const STATUSES: EntryStatus[] = ['Idea', 'Scripted', 'Designed', 'Scheduled', 'Posted'];
const FORMATS: ContentFormat[] = ['Reel', 'Carousel', 'Static', 'Story', 'Live'];
const FUNNELS: FunnelStage[] = ['Awareness', 'Consideration', 'Conversion', 'Retention'];

export function EntryDrawer({
  entry,
  accountSetup,
  language,
  pillars,
  onClose,
  onUpdate,
  onDelete,
  onCopy,
  onSaveCaption,
}: {
  entry: CalendarEntry | null;
  accountSetup: AccountSetup;
  language: CalendarLanguage;
  pillars: string[];
  onClose: () => void;
  onUpdate: (updated: CalendarEntry) => void;
  onDelete: (id: string) => void;
  onCopy: (text: string, label: string) => void;
  onSaveCaption: (tpl: Omit<SavedCaptionTemplate, 'id'>) => void;
}) {
  const [aiBusy, setAiBusy] = useState(false);
  const [aiErr, setAiErr] = useState('');
  const [hookVariations, setHookVariations] = useState<Array<{ angle: string; hookText: string }>>([]);
  const [rewriteTone, setRewriteTone] = useState<string>('bold');
  const [convertFormat, setConvertFormat] = useState<ContentFormat>('Reel');

  const runAi = async (
    action: 'regenerate' | 'rewrite_tone' | 'hook_variations' | 'convert_format'
  ) => {
    if (!entry) return;
    setAiBusy(true);
    setAiErr('');
    try {
      const res = await runEntryActionWithGemini({
        action,
        entry,
        accountSetup,
        targetTone: rewriteTone,
        targetFormat: convertFormat,
        language,
      });

      if (action === 'hook_variations') {
        setHookVariations(res.hooks || []);
      } else if (action === 'rewrite_tone') {
        onUpdate({
          ...entry,
          fullCaption: res.fullCaption || entry.fullCaption,
          cta: res.cta || entry.cta,
        });
      } else {
        onUpdate({
          ...entry,
          ...res,
          format: (res.format as ContentFormat) || entry.format,
          funnelStage: (res.funnelStage as FunnelStage) || entry.funnelStage,
        });
      }
    } catch (err: any) {
      setAiErr(err?.message || 'AI action failed.');
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {entry && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={`Edit post ${entry.title}`}
        >
          <div className="fixed inset-0" onClick={onClose} />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="relative z-10 w-full max-w-2xl bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full overflow-y-auto p-6 space-y-6 shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {entry.date} · {entry.dayOfWeek} · {entry.pillar}
                </p>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {entry.title}
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onDelete(entry.id);
                    onClose();
                  }}
                  aria-label="Delete calendar entry"
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close drawer"
                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Gemini Entry Toolbar */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-rose-500" />
                  Gemini Co-Pilot Actions
                </span>
                {aiBusy && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Updating...
                  </span>
                )}
              </div>

              {aiErr && <ErrorAlert message={aiErr} onDismiss={() => setAiErr('')} />}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={() => runAi('regenerate')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg ig-gradient-bg text-white disabled:opacity-50 btn-cinematic"
                >
                  <RefreshCw className="w-3 h-3" />
                  Regenerate Entry
                </button>

            <button
              type="button"
              disabled={aiBusy}
              onClick={() => runAi('hook_variations')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              <Wand2 className="w-3 h-3 text-rose-500" />
              Give 5 Hook Variations
            </button>

            <div className="flex items-center gap-1">
              <select
                value={rewriteTone}
                onChange={(e) => setRewriteTone(e.target.value)}
                className="px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="friendly">Friendly</option>
                <option value="luxury">Luxury</option>
                <option value="witty">Witty</option>
                <option value="educational">Educational</option>
                <option value="bold">Bold</option>
              </select>
              <button
                type="button"
                disabled={aiBusy}
                onClick={() => runAi('rewrite_tone')}
                className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
              >
                Rewrite Tone
              </button>
            </div>

            <div className="flex items-center gap-1">
              <select
                value={convertFormat}
                onChange={(e) => setConvertFormat(e.target.value as ContentFormat)}
                className="px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="Reel">Reel Script</option>
                <option value="Carousel">Carousel Slides</option>
                <option value="Story">Story Series</option>
              </select>
              <button
                type="button"
                disabled={aiBusy}
                onClick={() => runAi('convert_format')}
                className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
              >
                Convert Format
              </button>
            </div>
          </div>

          {hookVariations.length > 0 && (
            <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Click any hook variation to apply:
              </p>
              {hookVariations.map((h, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    onUpdate({ ...entry, hook: h.hookText });
                    setHookVariations([]);
                  }}
                  className="w-full text-left p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-rose-400 text-xs"
                >
                  <span className="font-semibold text-rose-600 dark:text-rose-400">{h.angle}: </span>
                  {h.hookText}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Metadata Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Date</label>
            <input
              type="date"
              value={entry.date}
              onChange={(e) => onUpdate({ ...entry, date: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Suggested Time</label>
            <input
              type="text"
              value={entry.suggestedTime}
              onChange={(e) => onUpdate({ ...entry, suggestedTime: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Status</label>
            <select
              value={entry.status}
              onChange={(e) => onUpdate({ ...entry, status: e.target.value as EntryStatus })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Format</label>
            <select
              value={entry.format}
              onChange={(e) => onUpdate({ ...entry, format: e.target.value as ContentFormat })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            >
              {FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Funnel Stage</label>
            <select
              value={entry.funnelStage}
              onChange={(e) => onUpdate({ ...entry, funnelStage: e.target.value as FunnelStage })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            >
              {FUNNELS.map((fn) => (
                <option key={fn} value={fn}>
                  {fn}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Content Pillar</label>
            <select
              value={entry.pillar}
              onChange={(e) => onUpdate({ ...entry, pillar: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            >
              {Array.from(new Set([...pillars, entry.pillar])).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Editable Fields */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Title / Topic
            </label>
            <input
              type="text"
              value={entry.title}
              onChange={(e) => onUpdate({ ...entry, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Hook (First 3 Seconds / Opening Line)
            </label>
            <textarea
              rows={2}
              value={entry.hook}
              onChange={(e) => onUpdate({ ...entry, hook: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Key Talking Points / Slide-by-Slide Outline (1 per line)
            </label>
            <textarea
              rows={4}
              value={entry.talkingPointsOrSlides.join('\n')}
              onChange={(e) =>
                onUpdate({
                  ...entry,
                  talkingPointsOrSlides: e.target.value.split('\n').filter(Boolean),
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Reel Script / Shot List / Visual Layout
            </label>
            <textarea
              rows={4}
              value={entry.reelScriptOrShotList}
              onChange={(e) => onUpdate({ ...entry, reelScriptOrShotList: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                On-Screen Text
              </label>
              <input
                type="text"
                value={entry.onScreenText}
                onChange={(e) => onUpdate({ ...entry, onScreenText: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Audio / Music Direction
              </label>
              <input
                type="text"
                value={entry.audioDirection}
                onChange={(e) => onUpdate({ ...entry, audioDirection: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Full Caption
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    onCopy(`${entry.fullCaption}\n\n${entry.hashtags.join(' ')}`, 'Caption + Hashtags')
                  }
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy Caption
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onSaveCaption({
                      title: entry.title,
                      pillar: entry.pillar,
                      tone: accountSetup.brandVoice,
                      caption: entry.fullCaption,
                      cta: entry.cta,
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs text-rose-600 dark:text-rose-400 hover:underline"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  Save to Library
                </button>
              </div>
            </div>
            <textarea
              rows={5}
              value={entry.fullCaption}
              onChange={(e) => onUpdate({ ...entry, fullCaption: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                CTA
              </label>
              <input
                type="text"
                value={entry.cta}
                onChange={(e) => onUpdate({ ...entry, cta: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Goal / Target KPI
              </label>
              <input
                type="text"
                value={entry.goalKpi}
                onChange={(e) => onUpdate({ ...entry, goalKpi: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Hashtags ({entry.hashtags.length})
            </label>
            <textarea
              rows={2}
              value={entry.hashtags.join(' ')}
              onChange={(e) =>
                onUpdate({
                  ...entry,
                  hashtags: e.target.value
                    .split(/\s+/)
                    .map((t) => t.trim())
                    .filter(Boolean),
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Alt Text (Instagram SEO)
              </label>
              <textarea
                rows={2}
                value={entry.altText}
                onChange={(e) => onUpdate({ ...entry, altText: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Creative Brief (Designer / AI Tool)
              </label>
              <textarea
                rows={2}
                value={entry.creativeBrief}
                onChange={(e) => onUpdate({ ...entry, creativeBrief: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Companion Story Ideas for This Day
            </label>
            <div className="space-y-2">
              {entry.storyIdeas.map((s, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs"
                >
                  <span className="font-semibold text-rose-600 dark:text-rose-400">{s.type}: </span>
                  {s.prompt}
                </div>
              ))}
            </div>
          </div>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
