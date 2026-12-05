import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { HelpCircle, X, ChevronRight, ChevronLeft, AlertCircle, CheckCircle2 } from 'lucide-react';
import { AppSection } from '../../types/instagram';

export function MetricTooltip({ label, description }: { label: string; description: string }) {
  const [open, setOpen] = useState(false);

  return (
    <span className="relative inline-flex items-center align-middle ml-1.5">
      <button
        type="button"
        aria-label={`Explain ${label}`}
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setTimeout(() => setOpen(false), 180)}
        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded-full p-0.5 transition-colors active:scale-90"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="tooltip"
            initial={{ opacity: 0, y: 4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-3 rounded-lg bg-slate-900 dark:bg-slate-800 text-slate-100 text-xs leading-relaxed shadow-lg border border-slate-700 z-50 text-left font-normal"
          >
            <p className="font-semibold text-white mb-0.5">{label}</p>
            <p className="text-slate-300">{description}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </span>
  );
}

export function ErrorAlert({ message, onDismiss }: { message: string; onDismiss?: () => void }) {
  if (!message) return null;
  return (
    <motion.div
      role="alert"
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-start justify-between gap-3 p-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 text-sm"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss error"
          className="text-rose-600 dark:text-rose-300 hover:opacity-75 p-0.5"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </motion.div>
  );
}

export function ToastBanner({
  toast,
  onClear,
}: {
  toast: { type: 'success' | 'error'; message: string } | null;
  onClear: () => void;
}) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 20, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 380, damping: 28 }}
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium ${
            toast.type === 'success'
              ? 'bg-white dark:bg-slate-900 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
              : 'bg-white dark:bg-slate-900 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={onClear}
            aria-label="Close notification"
            className="ml-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function LoadingSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3 animate-pulse" aria-busy="true" aria-label="Loading content">
      <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded-lg w-1/3" />
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-14 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full"
        />
      ))}
    </div>
  );
}

const TOUR_STEPS: Array<{
  title: string;
  body: string;
  section: AppSection;
  cta: string;
}> = [
  {
    title: '1. Preloaded Demo & Multi-Client Workspace',
    body: 'We preloaded a complete sample account (@bloomcraft.studio) so you can inspect the Audit Report, Calendar, and Planner right away—or create a new client profile from the sidebar switcher.',
    section: 'dashboard',
    cta: 'View Dashboard',
  },
  {
    title: '2. Privacy-First Data Input (No Login Needed)',
    body: 'We never scrape Instagram or ask for passwords. Enter metrics manually, map a CSV/JSON Instagram Insights export, or upload up to 6 screenshots for Gemini multimodal vision analysis.',
    section: 'audit',
    cta: 'Open Account & Data Wizard',
  },
  {
    title: '3. Deep AI Audit & Content Pillars',
    body: 'Generate a 0–100 Health Score across 7 dimensions, 3 rewritten SEO bios, hashtag tiers, SWOT, prioritized action plan, and 4–5 content pillars tailored to your niche.',
    section: 'audit',
    cta: 'Inspect Audit Report',
  },
  {
    title: '4. Batch Calendar & Drag-and-Drop Planner',
    body: 'Build 7 to 90-day calendars in English, Hindi, or Hinglish, drag posts across dates or Kanban columns, regenerate hooks/scripts with Gemini, and export to CSV, Excel, ICS, or PDF.',
    section: 'planner',
    cta: 'Open Interactive Planner',
  },
];

export function OnboardingTourModal({
  open,
  onClose,
  onNavigate,
}: {
  open: boolean;
  onClose: () => void;
  onNavigate: (section: AppSection) => void;
}) {
  const [stepIdx, setStepIdx] = useState(0);

  const step = TOUR_STEPS[stepIdx];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tour-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
                Quick Tour · Step {stepIdx + 1} of {TOUR_STEPS.length}
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Skip tour"
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={stepIdx}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.18 }}
              >
                <h2 id="tour-title" className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                  {step.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
                  {step.body}
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  onNavigate(step.section);
                  onClose();
                }}
                className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 underline underline-offset-4"
              >
                {step.cta}
              </button>

              <div className="flex items-center gap-2">
                {stepIdx > 0 && (
                  <button
                    type="button"
                    onClick={() => setStepIdx((i) => i - 1)}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 btn-cinematic"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Back
                  </button>
                )}
                {stepIdx < TOUR_STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setStepIdx((i) => i + 1)}
                    className="inline-flex items-center gap-1 px-4 py-2 text-xs font-semibold rounded-lg ig-gradient-bg text-white hover:opacity-95 btn-cinematic"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex items-center gap-1 px-4 py-2 text-xs font-semibold rounded-lg ig-gradient-bg text-white hover:opacity-95 btn-cinematic"
                  >
                    Get Started
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
