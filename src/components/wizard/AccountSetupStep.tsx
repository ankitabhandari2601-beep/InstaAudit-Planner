import React, { useState } from 'react';
import { ArrowRight, Plus, X, ShieldCheck } from 'lucide-react';
import { AccountSetup, BrandVoice, PrimaryGoal } from '../../types/instagram';

const NICHES = [
  'Skincare & Botanical Beauty',
  'Fashion & Apparel',
  'Food, Cafe & Bakery',
  'Fitness, Yoga & Wellness',
  'SaaS & Tech Product',
  'Personal Brand / Educator',
  'Home Decor & Lifestyle',
  'Travel & Hospitality',
  'Coaching & Consulting',
  'Finance & Investing',
  'Custom',
];

const GOALS: Array<{ value: PrimaryGoal; label: string }> = [
  { value: 'brand_awareness', label: 'Brand Awareness & Reach' },
  { value: 'leads', label: 'Lead Generation & Inquiries' },
  { value: 'sales', label: 'Direct Product / Service Sales' },
  { value: 'community', label: 'Community & Loyalty' },
  { value: 'personal_brand', label: 'Personal Brand Authority' },
];

const VOICES: Array<{ value: BrandVoice; label: string; desc: string }> = [
  { value: 'friendly', label: 'Friendly', desc: 'Warm, conversational, approachable' },
  { value: 'luxury', label: 'Luxury', desc: 'Refined, sensory, minimal' },
  { value: 'witty', label: 'Witty', desc: 'Playful, punchy, culturally sharp' },
  { value: 'educational', label: 'Educational', desc: 'Clear, structured, myth-busting' },
  { value: 'bold', label: 'Bold', desc: 'Direct, contrarian, high-energy' },
];

export function AccountSetupStep({
  value,
  onChange,
  onNext,
  onLoadSample,
}: {
  value: AccountSetup;
  onChange: (next: AccountSetup) => void;
  onNext: () => void;
  onLoadSample: () => void;
}) {
  const [competitorInput, setCompetitorInput] = useState('');

  const addCompetitor = () => {
    const cleaned = competitorInput.trim().replace(/^@/, '');
    if (!cleaned || value.competitors.length >= 5) return;
    if (!value.competitors.includes(cleaned)) {
      onChange({ ...value, competitors: [...value.competitors, cleaned] });
    }
    setCompetitorInput('');
  };

  const removeCompetitor = (handle: string) => {
    onChange({
      ...value,
      competitors: value.competitors.filter((c) => c !== handle),
    });
  };

  return (
    <div className="space-y-6">
      {/* Privacy & No-Scraping Assurance */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
          <div className="text-sm">
            <p className="font-semibold text-slate-900 dark:text-white">
              Privacy-First Account Audit (No Login or Scraping)
            </p>
            <p className="text-slate-600 dark:text-slate-400 text-xs mt-0.5">
              To respect your account security and Instagram policies, we never ask for your password or scrape private profiles. Everything runs from metrics, CSV/JSON exports, or screenshots you choose to share.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLoadSample}
          className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          Load Sample Account
        </button>
      </div>

      {/* Main Form Card */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onNext();
        }}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6"
      >
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Step 1: Account & Brand Profile
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Tell Gemini about your niche, audience, and production resources so every audit insight and content script fits your reality.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="ig-handle" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Instagram Handle *
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">@</span>
              <input
                id="ig-handle"
                type="text"
                required
                value={value.handle}
                onChange={(e) => onChange({ ...value, handle: e.target.value.replace(/^@/, '') })}
                placeholder="bloomcraft.studio"
                className="w-full pl-7 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Account Type
            </label>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              {(['Business', 'Creator'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onChange({ ...value, accountType: t })}
                  className={`py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                    value.accountType === t
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="ig-location" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              City / Target Location
            </label>
            <input
              id="ig-location"
              type="text"
              value={value.location}
              onChange={(e) => onChange({ ...value, location: e.target.value })}
              placeholder="e.g. Bengaluru, India"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div>
            <label htmlFor="ig-niche" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Niche / Industry
            </label>
            <select
              id="ig-niche"
              value={value.niche}
              onChange={(e) => onChange({ ...value, niche: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
            >
              {NICHES.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          {value.niche === 'Custom' && (
            <div>
              <label htmlFor="ig-custom-niche" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Custom Niche
              </label>
              <input
                id="ig-custom-niche"
                type="text"
                value={value.customNiche}
                onChange={(e) => onChange({ ...value, customNiche: e.target.value })}
                placeholder="Describe your exact niche"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
          )}

          <div>
            <label htmlFor="ig-goal" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Primary Goal
            </label>
            <select
              id="ig-goal"
              value={value.primaryGoal}
              onChange={(e) => onChange({ ...value, primaryGoal: e.target.value as PrimaryGoal })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
            >
              {GOALS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Target Audience */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Target Audience</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="aud-age" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Age Range
              </label>
              <input
                id="aud-age"
                type="text"
                value={value.targetAudience.ageRange}
                onChange={(e) =>
                  onChange({
                    ...value,
                    targetAudience: { ...value.targetAudience, ageRange: e.target.value },
                  })
                }
                placeholder="24–38"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm"
              />
            </div>
            <div>
              <label htmlFor="aud-gender" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Gender Split
              </label>
              <input
                id="aud-gender"
                type="text"
                value={value.targetAudience.gender}
                onChange={(e) =>
                  onChange({
                    ...value,
                    targetAudience: { ...value.targetAudience, gender: e.target.value },
                  })
                }
                placeholder="e.g. All genders or 75% Women"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm"
              />
            </div>
            <div>
              <label htmlFor="aud-interests" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Key Interests & Pain Points
              </label>
              <input
                id="aud-interests"
                type="text"
                value={value.targetAudience.interests}
                onChange={(e) =>
                  onChange({
                    ...value,
                    targetAudience: { ...value.targetAudience, interests: e.target.value },
                  })
                }
                placeholder="Clean skincare, mindful routines..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Products & Brand Voice */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <label htmlFor="ig-products" className="block text-sm font-semibold text-slate-900 dark:text-white mb-1.5">
              Products or Services Offered
            </label>
            <textarea
              id="ig-products"
              rows={3}
              value={value.productsOrServices}
              onChange={(e) => onChange({ ...value, productsOrServices: e.target.value })}
              placeholder="List your hero offers, price range, or lead magnet..."
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div>
            <span className="block text-sm font-semibold text-slate-900 dark:text-white mb-1.5">
              Brand Voice
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {VOICES.map((v) => {
                const active = value.brandVoice === v.value;
                return (
                  <button
                    key={v.value}
                    type="button"
                    onClick={() => onChange({ ...value, brandVoice: v.value })}
                    className={`p-2.5 rounded-xl border text-left transition-colors ${
                      active
                        ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-200'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <p className="text-xs font-semibold">{v.label}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                      {v.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Competitors, Capacity & Resources */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Competitors */}
          <div>
            <label htmlFor="comp-input" className="block text-sm font-semibold text-slate-900 dark:text-white mb-1.5">
              Competitors (up to 5 handles)
            </label>
            <div className="flex gap-2">
              <input
                id="comp-input"
                type="text"
                value={competitorInput}
                onChange={(e) => setCompetitorInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCompetitor();
                  }
                }}
                placeholder="@competitor"
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm"
              />
              <button
                type="button"
                onClick={addCompetitor}
                disabled={value.competitors.length >= 5}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-2.5 space-y-1">
              {value.competitors.map((c) => (
                <div
                  key={c}
                  className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-xs"
                >
                  <span className="font-medium">@{c}</span>
                  <button
                    type="button"
                    onClick={() => removeCompetitor(c)}
                    aria-label={`Remove @${c}`}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {value.competitors.length === 0 && (
                <p className="text-xs text-slate-400">No competitors added yet (optional).</p>
              )}
            </div>
          </div>

          {/* Posting Capacity */}
          <div>
            <span className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
              Weekly Posting Capacity
            </span>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label htmlFor="cap-posts" className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Posts / wk
                </label>
                <input
                  id="cap-posts"
                  type="number"
                  min={1}
                  max={21}
                  value={value.postingCapacity.postsPerWeek}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      postingCapacity: {
                        ...value.postingCapacity,
                        postsPerWeek: Number(e.target.value) || 1,
                      },
                    })
                  }
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="cap-reels" className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Reels / wk
                </label>
                <input
                  id="cap-reels"
                  type="number"
                  min={0}
                  max={14}
                  value={value.postingCapacity.reelsPerWeek}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      postingCapacity: {
                        ...value.postingCapacity,
                        reelsPerWeek: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="cap-stories" className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Stories / day
                </label>
                <input
                  id="cap-stories"
                  type="number"
                  min={0}
                  max={15}
                  value={value.postingCapacity.storiesPerDay}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      postingCapacity: {
                        ...value.postingCapacity,
                        storiesPerDay: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Content Resources */}
          <div>
            <span className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
              Available Production Resources
            </span>
            <div className="space-y-2">
              {[
                { key: 'shootsVideo' as const, label: 'Shoots original video / Reels on camera' },
                { key: 'hasDesigner' as const, label: 'Has dedicated graphic designer / editor' },
                { key: 'usesAiTools' as const, label: 'Uses AI image, script, or voice tools' },
              ].map((res) => (
                <label key={res.key} className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={value.contentResources[res.key]}
                    onChange={(e) =>
                      onChange({
                        ...value,
                        contentResources: {
                          ...value.contentResources,
                          [res.key]: e.target.checked,
                        },
                      })
                    }
                    className="rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                  />
                  <span>{res.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl ig-gradient-bg text-white text-sm font-semibold hover:opacity-95 transition-opacity"
          >
            Continue to Data Input
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
