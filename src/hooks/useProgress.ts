import { useCallback, useEffect, useState } from 'react';
import type { ExamAttempt, ExamDraft, UserProgress } from '../types/protocol';

const STORAGE_KEY = 'protocol-explorer-progress-v1';

const DEFAULT_PROGRESS: UserProgress = {
  theme: 'dark',
  completedProtocolSteps: {},
  completedProtocols: [],
  examDrafts: {},
  examAttempts: [],
  passedScenarios: [],
  completedBitcoinLessons: [],
};

function loadInitialProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      completedProtocolSteps: parsed.completedProtocolSteps ?? {},
      completedProtocols: parsed.completedProtocols ?? [],
      examDrafts: parsed.examDrafts ?? {},
      examAttempts: parsed.examAttempts ?? [],
      passedScenarios: parsed.passedScenarios ?? [],
      completedBitcoinLessons: parsed.completedBitcoinLessons ?? [],
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function useProgress() {
  const [progress, setProgress] = useState<UserProgress>(loadInitialProgress);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', progress.theme);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // ignore storage quota errors
    }
  }, [progress]);

  const toggleTheme = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const markProtocolStep = useCallback((protocolId: string, stepId: string, totalSteps: number) => {
    setProgress((prev) => {
      const existing = prev.completedProtocolSteps[protocolId] ?? [];
      if (existing.includes(stepId)) return prev;
      const nextSteps = [...existing, stepId];
      const isDone = nextSteps.length >= totalSteps;
      const nextCompleted =
        isDone && !prev.completedProtocols.includes(protocolId)
          ? [...prev.completedProtocols, protocolId]
          : prev.completedProtocols;
      return {
        ...prev,
        completedProtocolSteps: {
          ...prev.completedProtocolSteps,
          [protocolId]: nextSteps,
        },
        completedProtocols: nextCompleted,
      };
    });
  }, []);

  const saveExamDraft = useCallback((draft: ExamDraft) => {
    setProgress((prev) => ({
      ...prev,
      examDrafts: {
        ...prev.examDrafts,
        [draft.scenarioId]: draft,
      },
    }));
  }, []);

  const recordExamAttempt = useCallback((attempt: ExamAttempt) => {
    setProgress((prev) => {
      const passed =
        attempt.passed && !prev.passedScenarios.includes(attempt.scenarioId)
          ? [...prev.passedScenarios, attempt.scenarioId]
          : prev.passedScenarios;
      return {
        ...prev,
        examAttempts: [attempt, ...prev.examAttempts].slice(0, 30),
        passedScenarios: passed,
      };
    });
  }, []);

  const markBitcoinLessonComplete = useCallback((lessonId: number) => {
    setProgress((prev) => {
      if (prev.completedBitcoinLessons.includes(lessonId)) return prev;
      return {
        ...prev,
        completedBitcoinLessons: [...prev.completedBitcoinLessons, lessonId],
      };
    });
  }, []);

  return {
    progress,
    toggleTheme,
    markProtocolStep,
    saveExamDraft,
    recordExamAttempt,
    markBitcoinLessonComplete,
  };
}
