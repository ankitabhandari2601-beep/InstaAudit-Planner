import React, { useState } from 'react';
import { MotionConfig, AnimatePresence } from 'motion/react';
import { AppSection, CalendarEntry, MonthlySnapshot, SavedCaptionTemplate, SavedHashtagGroup } from './types/instagram';
import { useProjectsStore } from './hooks/useProjectsStore';
import { AppShell } from './components/layout/AppShell';
import { WizardStepper } from './components/wizard/WizardStepper';
import { AccountSetupStep } from './components/wizard/AccountSetupStep';
import { DataInputStep } from './components/wizard/DataInputStep';
import { AuditReportView } from './components/audit/AuditReportView';
import { CalendarGeneratorView } from './components/calendar/CalendarGeneratorView';
import { PlannerDashboardView } from './components/planner/PlannerDashboardView';
import { DashboardOverview } from './components/dashboard/DashboardOverview';
import { IdeasAndLibrariesView } from './components/ideas/IdeasAndLibrariesView';
import { ExportAndSettingsView } from './components/settings/ExportAndSettingsView';
import { OnboardingTourModal, ToastBanner, LoadingSkeleton } from './components/ui/CommonUI';
import { ClickBurstLayer, CinematicStage } from './components/ui/CinematicMotion';
import { generateAuditReportWithGemini, generateCalendarWithGemini } from './services/gemini';

export default function App() {
  const {
    projects,
    activeProject,
    setActiveProjectId,
    updateActiveProject,
    createProject,
    loadSampleIntoNewOrActive,
    deleteProject,
    importProject,
    darkMode,
    setDarkMode,
    showTour,
    setShowTour,
    dismissTour,
  } = useProjectsStore();

  const [activeSection, setActiveSection] = useState<AppSection>('dashboard');
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditError, setAuditError] = useState('');
  const [isGeneratingCal, setIsGeneratingCal] = useState(false);
  const [calProgress, setCalProgress] = useState<{
    completedBatches: number;
    totalBatches: number;
    label: string;
  } | null>(null);
  const [calError, setCalError] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    if (!message) return;
    setToast({ type, message });
    setTimeout(() => setToast(null), 3200);
  };

  const handleCopy = async (text: string, label: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      showToast(label ? `Copied ${label} to clipboard` : 'Copied to clipboard');
    } catch {
      showToast('Clipboard permission denied in browser.', 'error');
    }
  };

  const handleWizardStepSelect = (step: 1 | 2 | 3 | 4 | 5 | 6) => {
    updateActiveProject((prev) => ({ ...prev, currentWizardStep: step }));
    if (step <= 3) setActiveSection('audit');
    else if (step === 4) setActiveSection('calendar');
    else if (step === 5) setActiveSection('planner');
    else setActiveSection('settings');
  };

  const handleSectionSelect = (section: AppSection) => {
    setActiveSection(section);
    if (section === 'calendar') {
      updateActiveProject((prev) => ({ ...prev, currentWizardStep: 4 }));
    } else if (section === 'planner') {
      updateActiveProject((prev) => ({ ...prev, currentWizardStep: 5 }));
    } else if (section === 'settings') {
      updateActiveProject((prev) => ({ ...prev, currentWizardStep: 6 }));
    }
  };

  const handleRunAudit = async () => {
    setIsAuditing(true);
    setAuditError('');
    try {
      const report = await generateAuditReportWithGemini(
        activeProject.accountSetup,
        activeProject.dataInput
      );
      const defaultWeights: Record<string, number> = {};
      report.contentPillars.forEach((p) => {
        defaultWeights[p.id] = p.percentageShare;
      });
      updateActiveProject((prev) => ({
        ...prev,
        auditReport: report,
        currentWizardStep: 3,
        calendarConfig: {
          ...prev.calendarConfig,
          pillarWeights: defaultWeights,
        },
      }));
      setActiveSection('audit');
      showToast('AI Audit Report generated!');
    } catch (err: any) {
      setAuditError(err?.message || 'Could not generate audit report.');
    } finally {
      setIsAuditing(false);
    }
  };

  const handleGenerateCalendar = async () => {
    setIsGeneratingCal(true);
    setCalError('');
    setCalProgress({
      completedBatches: 0,
      totalBatches: Math.ceil(activeProject.calendarConfig.duration / 7),
      label: 'Starting Gemini calendar generation...',
    });
    try {
      const entries = await generateCalendarWithGemini(
        {
          accountSetup: activeProject.accountSetup,
          auditReport: activeProject.auditReport,
          calendarConfig: activeProject.calendarConfig,
        },
        (prog) => setCalProgress(prog)
      );
      updateActiveProject((prev) => ({
        ...prev,
        calendarEntries: entries,
        currentWizardStep: 5,
      }));
      setActiveSection('planner');
      showToast(`Generated ${entries.length} calendar entries!`);
    } catch (err: any) {
      setCalError(err?.message || 'Failed to generate content calendar.');
    } finally {
      setIsGeneratingCal(false);
    }
  };

  const handleSaveHashtagGroup = (group: Omit<SavedHashtagGroup, 'id'>) => {
    updateActiveProject((prev) => ({
      ...prev,
      hashtagGroups: [{ ...group, id: `hg-${Date.now()}` }, ...prev.hashtagGroups],
    }));
    showToast(`Saved "${group.name}" to Hashtag Manager`);
  };

  const handleSaveCaption = (tpl: Omit<SavedCaptionTemplate, 'id'>) => {
    updateActiveProject((prev) => ({
      ...prev,
      captionLibrary: [{ ...tpl, id: `cap-${Date.now()}` }, ...prev.captionLibrary],
    }));
    showToast(`Saved "${tpl.title}" to Caption Library`);
  };

  const handleAddMonthlySnapshot = (snap: MonthlySnapshot) => {
    updateActiveProject((prev) => ({
      ...prev,
      monthlySnapshots: [...prev.monthlySnapshots, snap],
    }));
    showToast(`Logged ${snap.monthLabel} metrics`);
  };

  const handleAddCalendarEntry = (entry: CalendarEntry) => {
    updateActiveProject((prev) => ({
      ...prev,
      calendarEntries: [...prev.calendarEntries, entry],
    }));
    showToast(`Scheduled "${entry.title}" on ${entry.date}`);
  };

  return (
    <MotionConfig reducedMotion="user">
      <ClickBurstLayer />
      <AppShell
        activeSection={activeSection}
        onSelectSection={handleSectionSelect}
        projects={projects}
        activeProject={activeProject}
        onSelectProject={setActiveProjectId}
        onCreateProject={(name) => {
          createProject(name);
          setActiveSection('audit');
        }}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        onOpenTour={() => setShowTour(true)}
      >
        {/* Persistent Multi-Step Wizard Progress Bar across Wizard views */}
        {activeSection !== 'dashboard' && activeSection !== 'ideas' && (
          <WizardStepper
            currentStep={activeProject.currentWizardStep}
            onSelectStep={handleWizardStepSelect}
            hasAudit={Boolean(activeProject.auditReport)}
            hasCalendar={activeProject.calendarEntries.length > 0}
          />
        )}

        <AnimatePresence mode="wait">
          <CinematicStage
            stageKey={`${activeProject.id}-${activeSection}-${
              activeSection === 'audit' ? activeProject.currentWizardStep : 'main'
            }`}
          >
            {activeSection === 'dashboard' && (
              <DashboardOverview
                project={activeProject}
                onNavigate={handleSectionSelect}
                onSelectWizardStep={handleWizardStepSelect}
                onAddMonthlySnapshot={handleAddMonthlySnapshot}
              />
            )}

            {activeSection === 'audit' && (
              <>
                {activeProject.currentWizardStep === 1 && (
                  <AccountSetupStep
                    value={activeProject.accountSetup}
                    onChange={(accountSetup) =>
                      updateActiveProject((prev) => ({
                        ...prev,
                        accountSetup,
                        name: accountSetup.handle ? `@${accountSetup.handle}` : prev.name,
                      }))
                    }
                    onNext={() =>
                      updateActiveProject((prev) => ({ ...prev, currentWizardStep: 2 }))
                    }
                    onLoadSample={() => {
                      loadSampleIntoNewOrActive();
                      showToast('Loaded @bloomcraft.studio sample data');
                    }}
                  />
                )}

                {activeProject.currentWizardStep === 2 && (
                  <>
                    <DataInputStep
                      accountSetup={activeProject.accountSetup}
                      value={activeProject.dataInput}
                      onChange={(dataInput) =>
                        updateActiveProject((prev) => ({ ...prev, dataInput }))
                      }
                      onBack={() =>
                        updateActiveProject((prev) => ({ ...prev, currentWizardStep: 1 }))
                      }
                      onRunAudit={handleRunAudit}
                      isAuditing={isAuditing}
                      auditError={auditError}
                      onLoadSample={() => {
                        loadSampleIntoNewOrActive();
                        showToast('Loaded @bloomcraft.studio sample data');
                      }}
                    />
                    {isAuditing && (
                      <div className="mt-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
                        <LoadingSkeleton rows={4} />
                      </div>
                    )}
                  </>
                )}

                {activeProject.currentWizardStep >= 3 && (
                  <AuditReportView
                    report={activeProject.auditReport}
                    handle={activeProject.accountSetup.handle}
                    dataInput={activeProject.dataInput}
                    onCopy={handleCopy}
                    onSaveHashtagGroup={handleSaveHashtagGroup}
                    onGoToCalendar={() => handleWizardStepSelect(4)}
                    onRegenerateAudit={handleRunAudit}
                    isAuditing={isAuditing}
                  />
                )}
              </>
            )}

            {activeSection === 'calendar' && (
              <CalendarGeneratorView
                accountSetup={activeProject.accountSetup}
                auditReport={activeProject.auditReport}
                config={activeProject.calendarConfig}
                onChange={(calendarConfig) =>
                  updateActiveProject((prev) => ({ ...prev, calendarConfig }))
                }
                onGenerate={handleGenerateCalendar}
                isGenerating={isGeneratingCal}
                progress={calProgress}
                error={calError}
                existingCount={activeProject.calendarEntries.length}
                onOpenPlanner={() => handleSectionSelect('planner')}
              />
            )}

            {activeSection === 'planner' && (
              <PlannerDashboardView
                entries={activeProject.calendarEntries}
                accountSetup={activeProject.accountSetup}
                auditReport={activeProject.auditReport}
                language={activeProject.calendarConfig.language}
                onUpdateEntries={(calendarEntries) =>
                  updateActiveProject((prev) => ({ ...prev, calendarEntries }))
                }
                onCopy={handleCopy}
                onSaveCaption={handleSaveCaption}
                onGoToGenerator={() => handleSectionSelect('calendar')}
              />
            )}

            {activeSection === 'ideas' && (
              <IdeasAndLibrariesView
                accountSetup={activeProject.accountSetup}
                auditReport={activeProject.auditReport}
                language={activeProject.calendarConfig.language}
                ideas={activeProject.ideasBank}
                hashtagGroups={activeProject.hashtagGroups}
                captionLibrary={activeProject.captionLibrary}
                calendarEntries={activeProject.calendarEntries}
                onUpdateIdeas={(ideasBank) =>
                  updateActiveProject((prev) => ({ ...prev, ideasBank }))
                }
                onUpdateHashtagGroups={(hashtagGroups) =>
                  updateActiveProject((prev) => ({ ...prev, hashtagGroups }))
                }
                onUpdateCaptionLibrary={(captionLibrary) =>
                  updateActiveProject((prev) => ({ ...prev, captionLibrary }))
                }
                onAddCalendarEntry={handleAddCalendarEntry}
                onCopy={handleCopy}
              />
            )}

            {activeSection === 'settings' && (
              <ExportAndSettingsView
                project={activeProject}
                projects={projects}
                darkMode={darkMode}
                onToggleDarkMode={() => setDarkMode((d) => !d)}
                onOpenTour={() => setShowTour(true)}
                onSelectProject={(id) => {
                  setActiveProjectId(id);
                  showToast('Switched active client profile');
                }}
                onDeleteProject={deleteProject}
                onImportProject={importProject}
                onReloadSample={loadSampleIntoNewOrActive}
                onNotify={(msg) => showToast(msg)}
              />
            )}
          </CinematicStage>
        </AnimatePresence>

        <OnboardingTourModal
          open={showTour}
          onClose={dismissTour}
          onNavigate={(sec) => {
            handleSectionSelect(sec);
            if (sec === 'audit') {
              updateActiveProject((prev) => ({ ...prev, currentWizardStep: 1 }));
            }
          }}
        />

        <ToastBanner toast={toast} onClear={() => setToast(null)} />
      </AppShell>
    </MotionConfig>
  );
}
