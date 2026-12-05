import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Calendar,
  FileDown,
  Upload,
  Download,
  Trash2,
  Sun,
  Moon,
  HelpCircle,
  RotateCcw,
} from 'lucide-react';
import { ProjectProfile } from '../../types/instagram';
import {
  exportCalendarCSV,
  exportCalendarExcel,
  exportCalendarICS,
  exportCalendarPDF,
  exportElementOrAuditPDF,
  exportProjectJSON,
} from '../../utils/exportUtils';
import { ErrorAlert } from '../ui/CommonUI';

export function ExportAndSettingsView({
  project,
  projects,
  darkMode,
  onToggleDarkMode,
  onOpenTour,
  onSelectProject,
  onDeleteProject,
  onImportProject,
  onReloadSample,
  onNotify,
}: {
  project: ProjectProfile;
  projects: ProjectProfile[];
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenTour: () => void;
  onSelectProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onImportProject: (proj: ProjectProfile) => void;
  onReloadSample: () => void;
  onNotify: (msg: string) => void;
}) {
  const [importError, setImportError] = useState('');

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (!parsed || !parsed.accountSetup || !parsed.dataInput) {
          setImportError('Invalid InstaAudit project JSON file.');
          return;
        }
        onImportProject(parsed as ProjectProfile);
        onNotify('Imported project JSON successfully.');
      } catch {
        setImportError('Could not read JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const handle = project.accountSetup.handle || 'instagram';

  return (
    <div className="space-y-6">
      {/* Calendar & Audit Exports */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Step 6: Export Calendar, Audit Report & Project Backup
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Download ready-to-share client deliverables or import/export your full workspace JSON.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <button
            type="button"
            disabled={project.calendarEntries.length === 0}
            onClick={() => {
              exportCalendarCSV(project.calendarEntries, handle);
              onNotify('Downloaded Calendar CSV.');
            }}
            className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-rose-400 text-left disabled:opacity-40 transition-colors"
          >
            <FileSpreadsheet className="w-5 h-5 text-rose-500 shrink-0" />
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">Export Calendar CSV</p>
              <p className="text-[11px] text-slate-500">Universal spreadsheet format</p>
            </div>
          </button>

          <button
            type="button"
            disabled={project.calendarEntries.length === 0}
            onClick={() => {
              exportCalendarExcel(project.calendarEntries, handle);
              onNotify('Downloaded Excel-compatible Calendar (.xls).');
            }}
            className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-rose-400 text-left disabled:opacity-40 transition-colors"
          >
            <FileSpreadsheet className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Export Excel Workbook
              </p>
              <p className="text-[11px] text-slate-500">Opens directly in Microsoft Excel</p>
            </div>
          </button>

          <button
            type="button"
            disabled={project.calendarEntries.length === 0}
            onClick={() => {
              exportCalendarICS(project.calendarEntries, handle);
              onNotify('Downloaded Google Calendar (.ics) file.');
            }}
            className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-rose-400 text-left disabled:opacity-40 transition-colors"
          >
            <Calendar className="w-5 h-5 text-sky-500 shrink-0" />
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Export ICS (Google Calendar)
              </p>
              <p className="text-[11px] text-slate-500">Import reminders into Calendar</p>
            </div>
          </button>

          <button
            type="button"
            disabled={project.calendarEntries.length === 0}
            onClick={() => {
              exportCalendarPDF(project.calendarEntries, handle);
              onNotify('Downloaded Calendar PDF.');
            }}
            className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-rose-400 text-left disabled:opacity-40 transition-colors"
          >
            <FileDown className="w-5 h-5 text-rose-500 shrink-0" />
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Export Printable Calendar PDF
              </p>
              <p className="text-[11px] text-slate-500">Clean client-ready schedule</p>
            </div>
          </button>

          <button
            type="button"
            disabled={!project.auditReport}
            onClick={() => {
              if (project.auditReport) {
                exportElementOrAuditPDF(null, project.auditReport, handle);
                onNotify('Downloaded Audit Report PDF.');
              }
            }}
            className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-rose-400 text-left disabled:opacity-40 transition-colors"
          >
            <FileDown className="w-5 h-5 text-violet-500 shrink-0" />
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Export Audit Report PDF
              </p>
              <p className="text-[11px] text-slate-500">Scores, summary & quick wins</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              exportProjectJSON(project);
              onNotify('Exported full project backup JSON.');
            }}
            className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-rose-400 text-left transition-colors"
          >
            <Download className="w-5 h-5 text-slate-600 dark:text-slate-300 shrink-0" />
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Export Project JSON
              </p>
              <p className="text-[11px] text-slate-500">Full backup for transfer</p>
            </div>
          </button>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Import Project JSON
            <input type="file" accept=".json,application/json" onChange={handleImportJson} className="hidden" />
          </label>
          <button
            type="button"
            onClick={() => {
              onReloadSample();
              onNotify('Reloaded sample account @bloomcraft.studio.');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset / Reload Sample Account
          </button>
        </div>

        {importError && <ErrorAlert message={importError} onDismiss={() => setImportError('')} />}
      </section>

      {/* Saved Client Profiles & Preferences */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Saved Client Profiles (localStorage)
          </h3>
          <div className="space-y-2">
            {projects.map((p) => {
              const isActive = p.id === project.id;
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between p-3 rounded-xl border ${
                    isActive
                      ? 'border-rose-500 bg-rose-50/50 dark:bg-rose-950/30'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectProject(p.id)}
                    className="text-left flex-1 min-w-0"
                  >
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {p.accountSetup.handle ? `@${p.accountSetup.handle}` : p.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {p.calendarEntries.length} posts · Updated{' '}
                      {new Date(p.updatedAt).toLocaleDateString()}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProject(p.id)}
                    aria-label={`Delete ${p.name}`}
                    className="p-1.5 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Workspace Preferences
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  Appearance Theme
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Switch between clean Light and Slate Dark mode
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleDarkMode}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700"
              >
                {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                {darkMode ? 'Light' : 'Dark'}
              </button>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  Onboarding Tour
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Replay the 4-step interactive walkthrough
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenTour}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                Start Tour
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
