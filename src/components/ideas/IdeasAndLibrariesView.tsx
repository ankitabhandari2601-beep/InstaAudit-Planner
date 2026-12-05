import React, { useMemo, useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { addDays, format } from 'date-fns';
import {
  Sparkles,
  Loader2,
  Plus,
  Copy,
  Trash2,
  CalendarPlus,
  Hash,
  FileText,
  Lightbulb,
} from 'lucide-react';
import {
  AccountSetup,
  AuditReport,
  CalendarEntry,
  CalendarLanguage,
  IdeaItem,
  SavedCaptionTemplate,
  SavedHashtagGroup,
} from '../../types/instagram';
import { generateIdeasBankWithGemini } from '../../services/gemini';
import { ErrorAlert } from '../ui/CommonUI';

function DraggableIdeaCard({
  idea,
  onScheduleToday,
  onDelete,
}: {
  idea: IdeaItem;
  onScheduleToday: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `idea:${idea.id}`,
  });

  const style: React.CSSProperties = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 40 }
    : {};

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={`p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-rose-400 cursor-grab active:cursor-grabbing space-y-2 ${
        isDragging ? 'opacity-75 shadow-lg' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
        <span className="font-semibold text-rose-600 dark:text-rose-400">
          {idea.format} · {idea.pillar}
        </span>
        <span>{idea.funnelStage}</span>
      </div>
      <h4 className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
        {idea.title}
      </h4>
      <p className="text-xs text-slate-600 dark:text-slate-300">Hook: {idea.hook}</p>
      <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onScheduleToday}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline"
        >
          <CalendarPlus className="w-3 h-3" />
          Add to Calendar
        </button>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onDelete}
          aria-label="Delete idea"
          className="text-slate-400 hover:text-rose-600"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

function CalendarDayDropSlot({
  dateIso,
  count,
}: {
  dateIso: string;
  count: number;
}) {
  const { isOver, setNodeRef } = useDroppable({ id: `drop-date:${dateIso}` });
  const parsed = new Date(dateIso + 'T00:00:00');
  return (
    <div
      ref={setNodeRef}
      className={`p-2.5 rounded-xl border text-xs transition-colors ${
        isOver
          ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40'
          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          {format(parsed, 'EEE, MMM d')}
        </span>
        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
          {count} {count === 1 ? 'post' : 'posts'}
        </span>
      </div>
    </div>
  );
}

export function IdeasAndLibrariesView({
  accountSetup,
  auditReport,
  language,
  ideas,
  hashtagGroups,
  captionLibrary,
  calendarEntries,
  onUpdateIdeas,
  onUpdateHashtagGroups,
  onUpdateCaptionLibrary,
  onAddCalendarEntry,
  onCopy,
}: {
  accountSetup: AccountSetup;
  auditReport: AuditReport | null;
  language: CalendarLanguage;
  ideas: IdeaItem[];
  hashtagGroups: SavedHashtagGroup[];
  captionLibrary: SavedCaptionTemplate[];
  calendarEntries: CalendarEntry[];
  onUpdateIdeas: (next: IdeaItem[]) => void;
  onUpdateHashtagGroups: (next: SavedHashtagGroup[]) => void;
  onUpdateCaptionLibrary: (next: SavedCaptionTemplate[]) => void;
  onAddCalendarEntry: (entry: CalendarEntry) => void;
  onCopy: (text: string, label: string) => void;
}) {
  const [subTab, setSubTab] = useState<'ideas' | 'hashtags' | 'captions'>('ideas');
  const [filterPillar, setFilterPillar] = useState('all');
  const [generatingIdeas, setGeneratingIdeas] = useState(false);
  const [ideasErr, setIdeasErr] = useState('');

  // Hashtag Manager form
  const [hgName, setHgName] = useState('');
  const [hgTier, setHgTier] = useState<SavedHashtagGroup['tier']>('Niche');
  const [hgTags, setHgTags] = useState('');

  // Caption Library form
  const [capTitle, setCapTitle] = useState('');
  const [capTone, setCapTone] = useState('Friendly');
  const [capBody, setCapBody] = useState('');
  const [capCta, setCapCta] = useState('');

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const pillars = useMemo(() => {
    const names = (auditReport?.contentPillars || []).map((p) => p.name);
    ideas.forEach((i) => {
      if (!names.includes(i.pillar)) names.push(i.pillar);
    });
    return names;
  }, [auditReport, ideas]);

  const upcoming14Days = useMemo(() => {
    const base = new Date();
    return Array.from({ length: 14 }).map((_, i) => format(addDays(base, i), 'yyyy-MM-dd'));
  }, []);

  const scheduleIdeaOnDate = (idea: IdeaItem, dateIso: string) => {
    const dayOfWeek = format(new Date(dateIso + 'T00:00:00'), 'EEEE');
    const newEntry: CalendarEntry = {
      id: `ce-idea-${Date.now()}`,
      date: dateIso,
      dayOfWeek,
      suggestedTime: '6:30 PM IST',
      timeReason: 'Scheduled from Ideas Bank',
      pillar: idea.pillar,
      format: idea.format,
      funnelStage: idea.funnelStage,
      title: idea.title,
      hook: idea.hook,
      talkingPointsOrSlides: [idea.notes || 'Key point 1', 'Key point 2', 'CTA'],
      reelScriptOrShotList: idea.notes || 'Expand hook into 30-second video or 5-slide carousel.',
      onScreenText: idea.hook,
      audioDirection: 'Trending background audio',
      fullCaption: `${idea.hook}\n\n${idea.notes}`,
      cta: 'Save this post and share with someone who needs it',
      hashtags: hashtagGroups[0]?.tags || ['#instagramgrowth'],
      altText: idea.title,
      creativeBrief: idea.notes || 'Aligned with brand visual kit.',
      storyIdeas: [{ type: 'Poll', prompt: 'Quick audience poll related to this topic' }],
      goalKpi: idea.goalKpi || 'Saves & Shares',
      status: 'Idea',
    };
    onAddCalendarEntry(newEntry);
    onCopy(`Scheduled "${idea.title}" on ${dateIso}`, '');
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId.startsWith('idea:') && overId.startsWith('drop-date:')) {
      const ideaId = activeId.slice(5);
      const dateIso = overId.slice(10);
      const found = ideas.find((i) => i.id === ideaId);
      if (found) {
        scheduleIdeaOnDate(found, dateIso);
      }
    }
  };

  const handleGenerate50Ideas = async () => {
    setGeneratingIdeas(true);
    setIdeasErr('');
    try {
      const generated = await generateIdeasBankWithGemini({
        accountSetup,
        pillars: auditReport?.contentPillars || [],
        language,
      });
      onUpdateIdeas([...generated, ...ideas]);
    } catch (err: any) {
      setIdeasErr(err?.message || 'Failed to generate ideas bank.');
    } finally {
      setGeneratingIdeas(false);
    }
  };

  const handleAddHashtagGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hgName.trim() || !hgTags.trim()) return;
    const parsedTags = hgTags
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));
    onUpdateHashtagGroups([
      {
        id: `hg-${Date.now()}`,
        name: hgName.trim(),
        tier: hgTier,
        tags: parsedTags,
        notes: 'Custom saved group',
      },
      ...hashtagGroups,
    ]);
    setHgName('');
    setHgTags('');
  };

  const handleAddCaption = (e: React.FormEvent) => {
    e.preventDefault();
    if (!capTitle.trim() || !capBody.trim()) return;
    onUpdateCaptionLibrary([
      {
        id: `cap-${Date.now()}`,
        title: capTitle.trim(),
        pillar: pillars[0] || 'General',
        tone: capTone,
        caption: capBody.trim(),
        cta: capCta.trim(),
      },
      ...captionLibrary,
    ]);
    setCapTitle('');
    setCapBody('');
    setCapCta('');
  };

  const filteredIdeas =
    filterPillar === 'all' ? ideas : ideas.filter((i) => i.pillar === filterPillar);

  return (
    <div className="space-y-6">
      {/* Sub-Tabs */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 gap-1 self-start">
          {[
            { id: 'ideas' as const, label: `Ideas Bank (${ideas.length})`, icon: Lightbulb },
            { id: 'hashtags' as const, label: `Hashtag Manager (${hashtagGroups.length})`, icon: Hash },
            { id: 'captions' as const, label: `Caption Library (${captionLibrary.length})`, icon: FileText },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  subTab === t.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {subTab === 'ideas' && (
          <button
            type="button"
            disabled={generatingIdeas}
            onClick={handleGenerate50Ideas}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl ig-gradient-bg text-white disabled:opacity-50 whitespace-nowrap"
          >
            {generatingIdeas ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Generating 50 Ideas...
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                Generate 50 Ideas with Gemini
              </>
            )}
          </button>
        )}
      </div>

      {ideasErr && <ErrorAlert message={ideasErr} onDismiss={() => setIdeasErr('')} />}

      {/* 1. Ideas Bank + Drag-into-Calendar Strip */}
      {subTab === 'ideas' && (
        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <div className="xl:col-span-8 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <select
                  value={filterPillar}
                  onChange={(e) => setFilterPillar(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                >
                  <option value="all">All Pillars ({ideas.length})</option>
                  {pillars.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Drag any idea card onto a date on the right to schedule it
                </span>
              </div>

              {filteredIdeas.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500">
                  No ideas in this pillar yet. Click "Generate 50 Ideas with Gemini" above.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredIdeas.map((idea) => (
                    <DraggableIdeaCard
                      key={idea.id}
                      idea={idea}
                      onScheduleToday={() => scheduleIdeaOnDate(idea, upcoming14Days[0])}
                      onDelete={() => onUpdateIdeas(ideas.filter((x) => x.id !== idea.id))}
                    />
                  ))}
                </div>
              )}
            </div>

            <aside className="xl:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  Quick-Schedule Drop Dates (Next 14 Days)
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Drop an idea card onto any date below to add it directly to your Planner.
                </p>
              </div>
              <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
                {upcoming14Days.map((iso) => (
                  <CalendarDayDropSlot
                    key={iso}
                    dateIso={iso}
                    count={calendarEntries.filter((e) => e.date === iso).length}
                  />
                ))}
              </div>
            </aside>
          </div>
        </DndContext>
      )}

      {/* 2. Hashtag Manager */}
      {subTab === 'hashtags' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddHashtagGroup}
            className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Create Hashtag Set
            </h3>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Group Name
              </label>
              <input
                type="text"
                required
                value={hgName}
                onChange={(e) => setHgName(e.target.value)}
                placeholder="e.g. Monsoon Skincare Reels"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Tier</label>
              <select
                value={hgTier}
                onChange={(e) => setHgTier(e.target.value as SavedHashtagGroup['tier'])}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              >
                <option value="Niche">Niche</option>
                <option value="Medium">Medium</option>
                <option value="Broad">Broad</option>
                <option value="Mixed">Mixed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Hashtags (space or comma separated)
              </label>
              <textarea
                rows={4}
                required
                value={hgTags}
                onChange={(e) => setHgTags(e.target.value)}
                placeholder="#cleanbeautyindia #skinbarrierrepair ..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-xl ig-gradient-bg text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              Save Hashtag Group
            </button>
          </form>

          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
            {hashtagGroups.map((g) => (
              <div
                key={g.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {g.name} · {g.tier} ({g.tags.length})
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onCopy(g.tags.join(' '), g.name)}
                        className="text-xs text-slate-500 hover:text-rose-600 inline-flex items-center gap-1"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Copy
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateHashtagGroups(hashtagGroups.filter((x) => x.id !== g.id))
                        }
                        aria-label={`Delete ${g.name}`}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs font-mono text-slate-600 dark:text-slate-300 leading-relaxed break-words">
                    {g.tags.join(' ')}
                  </p>
                </div>
                <p className="text-[11px] text-slate-400">{g.notes}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Caption Library */}
      {subTab === 'captions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddCaption}
            className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Save Caption Template
            </h3>
            <input
              type="text"
              required
              value={capTitle}
              onChange={(e) => setCapTitle(e.target.value)}
              placeholder="Template name..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            <input
              type="text"
              value={capTone}
              onChange={(e) => setCapTone(e.target.value)}
              placeholder="Tone (e.g. Educational, Witty)"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            <textarea
              rows={5}
              required
              value={capBody}
              onChange={(e) => setCapBody(e.target.value)}
              placeholder="Paste reusable caption framework..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            <input
              type="text"
              value={capCta}
              onChange={(e) => setCapCta(e.target.value)}
              placeholder="Default CTA..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-xl ig-gradient-bg text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              Save Template
            </button>
          </form>

          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
            {captionLibrary.map((cap) => (
              <div
                key={cap.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">{cap.title}</h4>
                    <p className="text-[11px] text-slate-500">
                      {cap.pillar} · {cap.tone}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onCopy(`${cap.caption}\n\n${cap.cta}`, cap.title)}
                      className="text-xs text-slate-500 hover:text-rose-600 inline-flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateCaptionLibrary(captionLibrary.filter((x) => x.id !== cap.id))
                      }
                      aria-label={`Delete ${cap.title}`}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl">
                  {cap.caption}
                </pre>
                {cap.cta && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    CTA: {cap.cta}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
