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
import {
  addDays,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
  differenceInCalendarDays,
} from 'date-fns';
import {
  Film,
  Layers,
  Image as ImageIcon,
  MessageCircle,
  Radio,
  Plus,
  Copy,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Search,
  Calendar as CalendarIcon,
} from 'lucide-react';
import {
  AccountSetup,
  AuditReport,
  CalendarEntry,
  CalendarLanguage,
  ContentFormat,
  EntryStatus,
  FunnelStage,
  SavedCaptionTemplate,
} from '../../types/instagram';
import { EntryDrawer } from './EntryDrawer';

const STATUSES: EntryStatus[] = ['Idea', 'Scripted', 'Designed', 'Scheduled', 'Posted'];

function FormatIcon({ format: fmt }: { format: ContentFormat }) {
  const cls = 'w-3.5 h-3.5 shrink-0';
  switch (fmt) {
    case 'Reel':
      return <Film className={cls} />;
    case 'Carousel':
      return <Layers className={cls} />;
    case 'Static':
      return <ImageIcon className={cls} />;
    case 'Story':
      return <MessageCircle className={cls} />;
    case 'Live':
      return <Radio className={cls} />;
  }
}

function DraggableEntryCard({
  entry,
  pillarColor,
  onClick,
}: {
  entry: CalendarEntry;
  pillarColor: string;
  onClick: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: entry.id,
  });

  const style: React.CSSProperties = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
        zIndex: 40,
      }
    : {};

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      className={`group p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-rose-400 cursor-grab active:cursor-grabbing text-left transition-shadow ${
        isDragging ? 'opacity-75 shadow-lg' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">
        <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: pillarColor }}
          />
          <FormatIcon format={entry.format} />
          <span>{entry.format}</span>
        </span>
        <span className="tabular-nums truncate">{entry.suggestedTime}</span>
      </div>
      <p className="text-xs font-semibold text-slate-900 dark:text-white line-clamp-2 leading-snug">
        {entry.title}
      </p>
      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 truncate">
        {entry.status} · {entry.funnelStage}
      </p>
    </div>
  );
}

function DroppableZone({
  id,
  className,
  children,
}: {
  id: string;
  className?: string;
  children: React.ReactNode;
}) {
  const { isOver, setNodeRef } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      className={`${className || ''} ${
        isOver ? 'ring-2 ring-rose-500 bg-rose-50/40 dark:bg-rose-950/30' : ''
      }`}
    >
      {children}
    </div>
  );
}

export function PlannerDashboardView({
  entries,
  accountSetup,
  auditReport,
  language,
  onUpdateEntries,
  onCopy,
  onSaveCaption,
  onGoToGenerator,
}: {
  entries: CalendarEntry[];
  accountSetup: AccountSetup;
  auditReport: AuditReport | null;
  language: CalendarLanguage;
  onUpdateEntries: (next: CalendarEntry[]) => void;
  onCopy: (text: string, label: string) => void;
  onSaveCaption: (tpl: Omit<SavedCaptionTemplate, 'id'>) => void;
  onGoToGenerator: () => void;
}) {
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'list' | 'kanban'>('month');
  const [cursorDate, setCursorDate] = useState<Date>(() => {
    if (entries.length > 0 && entries[0].date) {
      return parseISO(entries[0].date);
    }
    return new Date();
  });
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPillar, setFilterPillar] = useState('all');
  const [filterFormat, setFilterFormat] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterFunnel, setFilterFunnel] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);

  const [newEntryForm, setNewEntryForm] = useState<{
    date: string;
    suggestedTime: string;
    pillar: string;
    format: ContentFormat;
    funnelStage: FunnelStage;
    title: string;
    hook: string;
  }>({
    date: format(new Date(), 'yyyy-MM-dd'),
    suggestedTime: '6:30 PM IST',
    pillar: auditReport?.contentPillars?.[0]?.name || 'Education & Value',
    format: 'Reel',
    funnelStage: 'Awareness',
    title: '',
    hook: '',
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const pillarColorMap = useMemo(() => {
    const map: Record<string, string> = {};
    const palette = ['#E1306C', '#F56040', '#0EA5E9', '#10B981', '#8B5CF6'];
    (auditReport?.contentPillars || []).forEach((p, idx) => {
      map[p.name] = p.color || palette[idx % palette.length];
    });
    return map;
  }, [auditReport]);

  const allPillars = useMemo(() => {
    const set = new Set<string>(
      (auditReport?.contentPillars || []).map((p) => p.name)
    );
    entries.forEach((e) => set.add(e.pillar));
    return Array.from(set);
  }, [auditReport, entries]);

  const filteredEntries = useMemo(() => {
    return entries.filter((e) => {
      if (filterPillar !== 'all' && e.pillar !== filterPillar) return false;
      if (filterFormat !== 'all' && e.format !== filterFormat) return false;
      if (filterStatus !== 'all' && e.status !== filterStatus) return false;
      if (filterFunnel !== 'all' && e.funnelStage !== filterFunnel) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hit =
          e.title.toLowerCase().includes(q) ||
          e.hook.toLowerCase().includes(q) ||
          e.pillar.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [entries, filterPillar, filterFormat, filterStatus, filterFunnel, searchQuery]);

  // Gap Detector + Weekly Summary
  const diagnostics = useMemo(() => {
    const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
    const warnings: string[] = [];

    for (let i = 1; i < sorted.length; i++) {
      const gap = differenceInCalendarDays(parseISO(sorted[i].date), parseISO(sorted[i - 1].date));
      if (gap >= 3) {
        warnings.push(`${gap - 1}-day posting gap between ${sorted[i - 1].date} and ${sorted[i].date}`);
      }
    }

    for (let i = 2; i < sorted.length; i++) {
      if (
        sorted[i].format === sorted[i - 1].format &&
        sorted[i].format === sorted[i - 2].format
      ) {
        warnings.push(
          `3 consecutive ${sorted[i].format} posts starting ${sorted[i - 2].date} — mix formats for broader signals.`
        );
        break;
      }
    }

    const pillarCounts: Record<string, number> = {};
    const formatCounts: Record<string, number> = {};
    sorted.forEach((e) => {
      pillarCounts[e.pillar] = (pillarCounts[e.pillar] || 0) + 1;
      formatCounts[e.format] = (formatCounts[e.format] || 0) + 1;
    });

    if (sorted.length >= 4) {
      for (const [pillar, count] of Object.entries(pillarCounts)) {
        if (count / sorted.length > 0.5) {
          warnings.push(
            `Unbalanced pillar mix: "${pillar}" makes up ${Math.round(
              (count / sorted.length) * 100
            )}% of scheduled content.`
          );
        }
      }
    }

    return {
      warnings: warnings.slice(0, 4),
      pillarCounts,
      formatCounts,
      total: sorted.length,
    };
  }, [entries]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const entryId = String(active.id);
    const targetId = String(over.id);

    if (targetId.startsWith('day:')) {
      const nextDate = targetId.slice(4);
      const dayName = format(parseISO(nextDate), 'EEEE');
      onUpdateEntries(
        entries.map((e) =>
          e.id === entryId ? { ...e, date: nextDate, dayOfWeek: dayName } : e
        )
      );
    } else if (targetId.startsWith('status:')) {
      const nextStatus = targetId.slice(7) as EntryStatus;
      onUpdateEntries(
        entries.map((e) => (e.id === entryId ? { ...e, status: nextStatus } : e))
      );
    }
  };

  const handleCreateCustomEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEntryForm.title.trim()) return;
    const dayOfWeek = format(parseISO(newEntryForm.date), 'EEEE');
    const created: CalendarEntry = {
      id: `custom-${Date.now()}`,
      date: newEntryForm.date,
      dayOfWeek,
      suggestedTime: newEntryForm.suggestedTime,
      timeReason: 'Custom scheduled time slot',
      pillar: newEntryForm.pillar,
      format: newEntryForm.format,
      funnelStage: newEntryForm.funnelStage,
      title: newEntryForm.title.trim(),
      hook: newEntryForm.hook.trim() || 'Add your scroll-stopping hook...',
      talkingPointsOrSlides: ['Point 1', 'Point 2', 'Point 3'],
      reelScriptOrShotList: 'Outline your visuals and shots here.',
      onScreenText: '',
      audioDirection: 'Original audio or trending track',
      fullCaption: newEntryForm.hook.trim() || 'Write your caption and CTA here.',
      cta: 'Save and share with a friend',
      hashtags: ['#instagramstrategy'],
      altText: `${newEntryForm.title.trim()} visual description`,
      creativeBrief: 'Keep visual clean and aligned with brand typography.',
      storyIdeas: [{ type: 'Poll', prompt: 'Ask your audience a quick yes/no question' }],
      goalKpi: 'Saves & Shares',
      status: 'Idea',
    };
    onUpdateEntries([...entries, created]);
    setNewEntryForm({ ...newEntryForm, title: '', hook: '' });
    setShowAddModal(false);
    setSelectedEntryId(created.id);
  };

  const monthDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursorDate), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(cursorDate), { weekStartsOn: 1 });
    const days: Date[] = [];
    let d = start;
    while (d <= end) {
      days.push(d);
      d = addDays(d, 1);
    }
    return days;
  }, [cursorDate]);

  const weekDays = useMemo(() => {
    const start = startOfWeek(cursorDate, { weekStartsOn: 1 });
    return Array.from({ length: 7 }).map((_, i) => addDays(start, i));
  }, [cursorDate]);

  const selectedEntry = entries.find((e) => e.id === selectedEntryId) || null;

  if (entries.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-4">
        <CalendarIcon className="w-8 h-8 mx-auto text-rose-500" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Your Content Planner Is Empty
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Generate a 7 to 90-day calendar with Gemini AI or add a custom post to start dragging items across dates and status columns.
        </p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={onGoToGenerator}
            className="px-5 py-2.5 text-sm font-semibold rounded-xl ig-gradient-bg text-white"
          >
            Generate Calendar with Gemini
          </button>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700"
          >
            Add Custom Entry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* View Mode Switcher */}
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 gap-1 self-start">
            {(
              [
                ['month', 'Month'],
                ['week', 'Week'],
                ['list', 'List'],
                ['kanban', 'Kanban'],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  viewMode === mode
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Date Navigation + Add Button */}
          <div className="flex flex-wrap items-center gap-2">
            {(viewMode === 'month' || viewMode === 'week') && (
              <div className="inline-flex items-center gap-1 border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-1">
                <button
                  type="button"
                  aria-label="Previous period"
                  onClick={() =>
                    setCursorDate((d) => addDays(d, viewMode === 'week' ? -7 : -30))
                  }
                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-semibold px-2 tabular-nums whitespace-nowrap">
                  {viewMode === 'month'
                    ? format(cursorDate, 'MMMM yyyy')
                    : `Week of ${format(weekDays[0], 'MMM d')}`}
                </span>
                <button
                  type="button"
                  aria-label="Next period"
                  onClick={() =>
                    setCursorDate((d) => addDays(d, viewMode === 'week' ? 7 : 30))
                  }
                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl ig-gradient-bg text-white whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Custom Entry
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title or hook..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
          </div>
          <select
            value={filterPillar}
            onChange={(e) => setFilterPillar(e.target.value)}
            aria-label="Filter by pillar"
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          >
            <option value="all">All Pillars</option>
            {allPillars.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <select
            value={filterFormat}
            onChange={(e) => setFilterFormat(e.target.value)}
            aria-label="Filter by format"
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          >
            <option value="all">All Formats</option>
            {(['Reel', 'Carousel', 'Static', 'Story', 'Live'] as const).map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            aria-label="Filter by status"
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          >
            <option value="all">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={filterFunnel}
            onChange={(e) => setFilterFunnel(e.target.value)}
            aria-label="Filter by funnel stage"
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          >
            <option value="all">All Funnel Stages</option>
            {(['Awareness', 'Consideration', 'Conversion', 'Retention'] as const).map((fn) => (
              <option key={fn} value={fn}>
                {fn}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Planner + Weekly Summary / Gap Detector Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-9">
          <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
            {/* Month View */}
            {viewMode === 'month' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                    <div
                      key={d}
                      className="py-2 px-2 text-xs font-semibold text-slate-500 dark:text-slate-400 text-center"
                    >
                      {d}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7">
                  {monthDays.map((dayObj) => {
                    const iso = format(dayObj, 'yyyy-MM-dd');
                    const dayEntries = filteredEntries.filter((e) => e.date === iso);
                    const inMonth = isSameMonth(dayObj, cursorDate);
                    return (
                      <DroppableZone
                        key={iso}
                        id={`day:${iso}`}
                        className={`min-h-[120px] p-1.5 border-r border-b border-slate-100 dark:border-slate-800/80 ${
                          inMonth ? '' : 'bg-slate-50/50 dark:bg-slate-950/40 opacity-60'
                        }`}
                      >
                        <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mb-1 px-1">
                          {format(dayObj, 'd')}
                        </div>
                        <div className="space-y-1.5">
                          {dayEntries.map((entry) => (
                            <DraggableEntryCard
                              key={entry.id}
                              entry={entry}
                              pillarColor={pillarColorMap[entry.pillar] || '#E1306C'}
                              onClick={() => setSelectedEntryId(entry.id)}
                            />
                          ))}
                        </div>
                      </DroppableZone>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Week View */}
            {viewMode === 'week' && (
              <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
                {weekDays.map((dayObj) => {
                  const iso = format(dayObj, 'yyyy-MM-dd');
                  const dayEntries = filteredEntries.filter((e) => e.date === iso);
                  return (
                    <DroppableZone
                      key={iso}
                      id={`day:${iso}`}
                      className="min-h-[260px] p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5"
                    >
                      <div className="pb-2 border-b border-slate-100 dark:border-slate-800">
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                          {format(dayObj, 'EEE')}
                        </p>
                        <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                          {format(dayObj, 'MMM d')}
                        </p>
                      </div>
                      <div className="space-y-2">
                        {dayEntries.map((entry) => (
                          <DraggableEntryCard
                            key={entry.id}
                            entry={entry}
                            pillarColor={pillarColorMap[entry.pillar] || '#E1306C'}
                            onClick={() => setSelectedEntryId(entry.id)}
                          />
                        ))}
                      </div>
                    </DroppableZone>
                  );
                })}
              </div>
            )}

            {/* List / Table View */}
            {viewMode === 'list' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-3 px-4 font-semibold">Date & Time</th>
                      <th className="py-3 px-3 font-semibold">Format</th>
                      <th className="py-3 px-3 font-semibold">Pillar</th>
                      <th className="py-3 px-3 font-semibold">Title & Hook</th>
                      <th className="py-3 px-3 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredEntries
                      .slice()
                      .sort((a, b) => a.date.localeCompare(b.date))
                      .map((entry) => (
                        <tr
                          key={entry.id}
                          onClick={() => setSelectedEntryId(entry.id)}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                        >
                          <td className="py-3 px-4 whitespace-nowrap font-mono tabular-nums text-slate-700 dark:text-slate-200">
                            {entry.date} · {entry.suggestedTime}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 font-medium">
                              <FormatIcon format={entry.format} />
                              {entry.format}
                            </span>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{
                                  backgroundColor: pillarColorMap[entry.pillar] || '#E1306C',
                                }}
                              />
                              {entry.pillar}
                            </span>
                          </td>
                          <td className="py-3 px-3 max-w-md">
                            <p className="font-semibold text-slate-900 dark:text-white truncate">
                              {entry.title}
                            </p>
                            <p className="text-slate-500 dark:text-slate-400 truncate">
                              {entry.hook}
                            </p>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap font-medium text-slate-700 dark:text-slate-300">
                            {entry.status}
                          </td>
                          <td
                            className="py-3 px-4 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                onCopy(
                                  `${entry.fullCaption}\n\n${entry.hashtags.join(' ')}`,
                                  entry.title
                                )
                              }
                              className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-600"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              Copy
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Kanban View */}
            {viewMode === 'kanban' && (
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
                {STATUSES.map((status) => {
                  const colItems = filteredEntries.filter((e) => e.status === status);
                  return (
                    <DroppableZone
                      key={status}
                      id={`status:${status}`}
                      className="min-h-[360px] p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5"
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {status}
                        </span>
                        <span className="text-xs font-mono tabular-nums text-slate-500">
                          {colItems.length}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {colItems.map((entry) => (
                          <DraggableEntryCard
                            key={entry.id}
                            entry={entry}
                            pillarColor={pillarColorMap[entry.pillar] || '#E1306C'}
                            onClick={() => setSelectedEntryId(entry.id)}
                          />
                        ))}
                      </div>
                    </DroppableZone>
                  );
                })}
              </div>
            )}
          </DndContext>
        </div>

        {/* Right Summary & Gap Detector Panel */}
        <aside className="xl:col-span-3 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
              Gap & Balance Detector
            </h3>
            {diagnostics.warnings.length === 0 ? (
              <p className="text-xs text-emerald-700 dark:text-emerald-300">
                Healthy cadence: balanced formats, no long posting gaps, and well-distributed pillars.
              </p>
            ) : (
              <ul className="space-y-2 text-xs text-amber-800 dark:text-amber-300 list-disc pl-4">
                {diagnostics.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-4">
            <div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                Calendar Workload Summary
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                {diagnostics.total} total scheduled posts · Drag cards to reschedule
              </p>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="text-[11px] font-semibold text-slate-500">By Format</p>
              {Object.entries(diagnostics.formatCounts).map(([fmt, cnt]) => (
                <div key={fmt} className="flex items-center justify-between text-xs">
                  <span className="text-slate-700 dark:text-slate-300">{fmt}</span>
                  <span className="font-mono tabular-nums font-semibold">{cnt}</span>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="text-[11px] font-semibold text-slate-500">By Pillar</p>
              {Object.entries(diagnostics.pillarCounts).map(([pillar, cnt]) => (
                <div key={pillar} className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 truncate text-slate-700 dark:text-slate-300">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: pillarColorMap[pillar] || '#E1306C' }}
                    />
                    <span className="truncate">{pillar}</span>
                  </span>
                  <span className="font-mono tabular-nums font-semibold shrink-0">{cnt}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Add Custom Entry Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Add custom calendar entry"
        >
          <form
            onSubmit={handleCreateCustomEntry}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Add Custom Calendar Entry
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={newEntryForm.date}
                  onChange={(e) => setNewEntryForm({ ...newEntryForm, date: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Time</label>
                <input
                  type="text"
                  value={newEntryForm.suggestedTime}
                  onChange={(e) =>
                    setNewEntryForm({ ...newEntryForm, suggestedTime: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Format
                </label>
                <select
                  value={newEntryForm.format}
                  onChange={(e) =>
                    setNewEntryForm({ ...newEntryForm, format: e.target.value as ContentFormat })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                >
                  {(['Reel', 'Carousel', 'Static', 'Story', 'Live'] as const).map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Funnel
                </label>
                <select
                  value={newEntryForm.funnelStage}
                  onChange={(e) =>
                    setNewEntryForm({
                      ...newEntryForm,
                      funnelStage: e.target.value as FunnelStage,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                >
                  {(['Awareness', 'Consideration', 'Conversion', 'Retention'] as const).map((fn) => (
                    <option key={fn} value={fn}>
                      {fn}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Pillar</label>
              <select
                value={newEntryForm.pillar}
                onChange={(e) => setNewEntryForm({ ...newEntryForm, pillar: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              >
                {allPillars.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Title / Topic *
              </label>
              <input
                type="text"
                required
                value={newEntryForm.title}
                onChange={(e) => setNewEntryForm({ ...newEntryForm, title: e.target.value })}
                placeholder="e.g. Behind the scenes of Diwali gift packing"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Hook</label>
              <input
                type="text"
                value={newEntryForm.hook}
                onChange={(e) => setNewEntryForm({ ...newEntryForm, hook: e.target.value })}
                placeholder="Opening line..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold rounded-xl ig-gradient-bg text-white"
              >
                Add to Calendar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Side Drawer */}
      <EntryDrawer
        entry={selectedEntry}
        accountSetup={accountSetup}
        language={language}
        pillars={allPillars}
        onClose={() => setSelectedEntryId(null)}
        onUpdate={(updated) =>
          onUpdateEntries(entries.map((e) => (e.id === updated.id ? updated : e)))
        }
        onDelete={(id) => onUpdateEntries(entries.filter((e) => e.id !== id))}
        onCopy={onCopy}
        onSaveCaption={onSaveCaption}
      />
    </div>
  );
}
