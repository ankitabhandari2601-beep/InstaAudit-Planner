import React from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';

export interface WizardStepMeta {
  step: 1 | 2 | 3 | 4 | 5 | 6;
  label: string;
}

const STEPS: WizardStepMeta[] = [
  { step: 1, label: 'Account Setup' },
  { step: 2, label: 'Data Input' },
  { step: 3, label: 'AI Audit Report' },
  { step: 4, label: 'Calendar Generator' },
  { step: 5, label: 'Interactive Planner' },
  { step: 6, label: 'Export & Save' },
];

export function WizardStepper({
  currentStep,
  onSelectStep,
  hasAudit,
  hasCalendar,
}: {
  currentStep: 1 | 2 | 3 | 4 | 5 | 6;
  onSelectStep: (step: 1 | 2 | 3 | 4 | 5 | 6) => void;
  hasAudit: boolean;
  hasCalendar: boolean;
}) {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 mb-6 no-print">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
          Workflow Progress · Step {currentStep} of 6
        </span>
        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {Math.round((currentStep / 6) * 100)}% complete
        </span>
      </div>

      {/* Animated Progress Bar */}
      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-4">
        <motion.div
          className="h-full ig-gradient-bg"
          initial={false}
          animate={{ width: `${(currentStep / 6) * 100}%` }}
          transition={{ type: 'spring', stiffness: 260, damping: 28 }}
        />
      </div>

      {/* Step Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {STEPS.map((item) => {
          const isCurrent = currentStep === item.step;
          const isCompleted =
            item.step < currentStep ||
            (item.step === 3 && hasAudit) ||
            (item.step === 4 && hasCalendar);

          return (
            <motion.button
              key={item.step}
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => onSelectStep(item.step)}
              className={`relative flex items-center gap-2 px-3 py-2 rounded-xl text-left text-xs font-medium border transition-colors ${
                isCurrent
                  ? 'border-rose-500 text-rose-700 dark:text-rose-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              {isCurrent && (
                <motion.span
                  layoutId="wizard-active-step"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className="absolute inset-0 rounded-xl bg-rose-50 dark:bg-rose-950/40"
                  aria-hidden="true"
                />
              )}
              <span
                className={`relative z-10 w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0 tabular-nums ${
                  isCurrent
                    ? 'ig-gradient-bg text-white'
                    : isCompleted
                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                {isCompleted && !isCurrent ? <Check className="w-3 h-3" /> : item.step}
              </span>
              <span className="relative z-10 truncate">{item.label}</span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
