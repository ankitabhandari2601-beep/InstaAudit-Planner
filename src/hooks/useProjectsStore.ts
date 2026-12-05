import { useEffect, useState, useCallback } from 'react';
import { createBlankProject, SAMPLE_PROJECT } from '../data/sampleProject';
import { ProjectProfile } from '../types/instagram';

const PROJECTS_STORAGE_KEY = 'instaaudit_projects_v1';
const ACTIVE_ID_STORAGE_KEY = 'instaaudit_active_project_v1';
const THEME_STORAGE_KEY = 'instaaudit_theme_v1';
const TOUR_DISMISSED_KEY = 'instaaudit_tour_done_v1';

export function useProjectsStore() {
  const [projects, setProjects] = useState<ProjectProfile[]>(() => {
    try {
      const raw = localStorage.getItem(PROJECTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Fallback to sample
    }
    return [SAMPLE_PROJECT];
  });

  const [activeProjectId, setActiveProjectId] = useState<string>(() => {
    try {
      const savedId = localStorage.getItem(ACTIVE_ID_STORAGE_KEY);
      if (savedId) return savedId;
    } catch {
      // ignore
    }
    return SAMPLE_PROJECT.id;
  });

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
    } catch {
      // ignore
    }
    return false;
  });

  const [showTour, setShowTour] = useState<boolean>(() => {
    try {
      return localStorage.getItem(TOUR_DISMISSED_KEY) !== 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // Ignore quota errors on large screenshots
    }
  }, [projects]);

  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_ID_STORAGE_KEY, activeProjectId);
    } catch {
      // ignore
    }
  }, [activeProjectId]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  const activeProject =
    projects.find((p) => p.id === activeProjectId) || projects[0] || SAMPLE_PROJECT;

  const updateActiveProject = useCallback(
    (updater: (prev: ProjectProfile) => ProjectProfile) => {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === activeProject.id
            ? { ...updater(p), updatedAt: new Date().toISOString() }
            : p
        )
      );
    },
    [activeProject.id]
  );

  const createProject = useCallback((name: string) => {
    const fresh = createBlankProject(name.trim() || 'New Instagram Account');
    setProjects((prev) => [...prev, fresh]);
    setActiveProjectId(fresh.id);
    return fresh;
  }, []);

  const loadSampleIntoNewOrActive = useCallback(() => {
    const existing = projects.find((p) => p.id === SAMPLE_PROJECT.id);
    if (existing) {
      setProjects((prev) =>
        prev.map((p) => (p.id === SAMPLE_PROJECT.id ? { ...SAMPLE_PROJECT } : p))
      );
      setActiveProjectId(SAMPLE_PROJECT.id);
    } else {
      setProjects((prev) => [{ ...SAMPLE_PROJECT }, ...prev]);
      setActiveProjectId(SAMPLE_PROJECT.id);
    }
  }, [projects]);

  const deleteProject = useCallback(
    (id: string) => {
      setProjects((prev) => {
        const filtered = prev.filter((p) => p.id !== id);
        if (filtered.length === 0) {
          const fallback = createBlankProject('My Instagram Account');
          setActiveProjectId(fallback.id);
          return [fallback];
        }
        if (id === activeProjectId) {
          setActiveProjectId(filtered[0].id);
        }
        return filtered;
      });
    },
    [activeProjectId]
  );

  const importProject = useCallback((proj: ProjectProfile) => {
    const imported: ProjectProfile = {
      ...proj,
      id: `imported-${Date.now()}`,
      name: proj.name || `@${proj.accountSetup?.handle || 'imported'}`,
      updatedAt: new Date().toISOString(),
    };
    setProjects((prev) => [...prev, imported]);
    setActiveProjectId(imported.id);
  }, []);

  const dismissTour = useCallback(() => {
    setShowTour(false);
    try {
      localStorage.setItem(TOUR_DISMISSED_KEY, 'true');
    } catch {
      // ignore
    }
  }, []);

  return {
    projects,
    activeProject,
    activeProjectId,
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
  };
}
