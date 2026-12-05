import { addDays, format } from 'date-fns';
import {
  AccountSetup,
  AuditReport,
  CalendarConfig,
  CalendarEntry,
  ContentFormat,
  DataInput,
  IdeaItem,
  MonthlySnapshot,
  ScreenshotAnalysis,
  UploadedScreenshot,
} from '../types/instagram';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export async function analyzeScreenshotsWithGemini(
  screenshots: UploadedScreenshot[],
  accountSetup: AccountSetup
): Promise<ScreenshotAnalysis> {
  return postJson<ScreenshotAnalysis>('/api/gemini/analyze-screenshots', {
    screenshots,
    accountSetup,
  });
}

export async function generateAuditReportWithGemini(
  accountSetup: AccountSetup,
  dataInput: DataInput
): Promise<AuditReport> {
  return postJson<AuditReport>('/api/gemini/audit', {
    accountSetup,
    dataInput,
  });
}

export async function suggestEventsWithGemini(
  startDate: string,
  duration: number,
  location: string,
  niche: string
): Promise<string[]> {
  const res = await postJson<{ events: string[] }>('/api/gemini/suggest-events', {
    startDate,
    duration,
    location,
    niche,
  });
  return res.events || [];
}

export async function generateCalendarWithGemini(
  params: {
    accountSetup: AccountSetup;
    auditReport: AuditReport | null;
    calendarConfig: CalendarConfig;
  },
  onProgress?: (progress: { completedBatches: number; totalBatches: number; label: string }) => void
): Promise<CalendarEntry[]> {
  const { accountSetup, auditReport, calendarConfig } = params;
  const duration = calendarConfig.duration;
  const batchLength = 7;
  const totalBatches = Math.max(1, Math.ceil(duration / batchLength));

  const allEntries: CalendarEntry[] = [];
  const start = new Date(calendarConfig.startDate + 'T00:00:00');

  for (let i = 0; i < totalBatches; i++) {
    const batchDays = Math.min(batchLength, duration - i * batchLength);
    const batchStart = format(addDays(start, i * batchLength), 'yyyy-MM-dd');
    const postsInBatch = Math.max(
      1,
      Math.round((calendarConfig.postsPerWeek / 7) * batchDays)
    );

    onProgress?.({
      completedBatches: i,
      totalBatches,
      label: `Generating Week ${i + 1} of ${totalBatches} (${batchStart})...`,
    });

    const data = await postJson<{ entries: Omit<CalendarEntry, 'id'>[] }>(
      '/api/gemini/calendar-batch',
      {
        accountSetup,
        auditReport,
        calendarConfig,
        batchStartDate: batchStart,
        batchDays,
        postsInBatch,
        batchIndex: i,
        totalBatches,
        existingTitles: allEntries.map((e) => e.title),
      }
    );

    const normalized = (data.entries || []).map((item, idx) => ({
      ...item,
      id: `ce-${Date.now()}-${i}-${idx}`,
      status: item.status || 'Idea',
    })) as CalendarEntry[];

    allEntries.push(...normalized);
  }

  onProgress?.({
    completedBatches: totalBatches,
    totalBatches,
    label: `Completed ${allEntries.length} calendar entries.`,
  });

  return allEntries;
}

export async function runEntryActionWithGemini(params: {
  action: 'regenerate' | 'rewrite_tone' | 'hook_variations' | 'convert_format';
  entry: CalendarEntry;
  accountSetup: AccountSetup;
  targetTone?: string;
  targetFormat?: ContentFormat;
  language?: string;
}) {
  return postJson<any>('/api/gemini/entry-action', params);
}

export async function generateIdeasBankWithGemini(params: {
  accountSetup: AccountSetup;
  pillars: Array<{ name: string }>;
  language?: string;
}): Promise<IdeaItem[]> {
  const res = await postJson<{ ideas: Omit<IdeaItem, 'id'>[] }>('/api/gemini/ideas-bank', params);
  return (res.ideas || []).map((idea, idx) => ({
    ...idea,
    id: `idea-${Date.now()}-${idx}`,
  })) as IdeaItem[];
}

export async function compareMonthlySnapshotsWithGemini(params: {
  accountSetup: AccountSetup;
  previousSnapshot: MonthlySnapshot;
  newSnapshot: MonthlySnapshot;
}): Promise<string> {
  const res = await postJson<{ summary: string }>('/api/gemini/monthly-compare', params);
  return res.summary || '';
}
