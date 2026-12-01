import { useCallback, useEffect, useState } from 'react';
import type { K8sExamAttempt, K8sExamDraft, K8sUserProgress } from '../types/k8s';

const STORAGE_KEY = 'k8s-explorer-progress-v1';

const DEFAULT_PROGRESS: K8sUserProgress = {
  theme: 'dark',
  completedTopicSteps: {},
  completedTopics: [],
  completedLabs: [],
  examDrafts: {},
  examAttempts: [],
  passedScenarios: [],
};

function loadInitial(): K8sUserProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<K8sUserProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      completedTopicSteps: parsed.completedTopicSteps ?? {},
      completedTopics: parsed.completedTopics ?? [],
      completedLabs: parsed.completedLabs ?? [],
      examDrafts: parsed.examDrafts ?? {},
      examAttempts: parsed.examAttempts ?? [],
      passedScenarios: parsed.passedScenarios ?? [],
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function useK8sProgress() {
  const [progress, setProgress] = useState<K8sUserProgress>(loadInitial);

  useEffect(() => {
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

  const markTopicStep = useCallback((topicId: string, stepId: string, totalSteps: number) => {
    setProgress((prev) => {
      const existing = prev.completedTopicSteps[topicId] ?? [];
      if (existing.includes(stepId)) return prev;
      const nextSteps = [...existing, stepId];
      const isDone = nextSteps.length >= totalSteps;
      const nextCompleted =
        isDone && !prev.completedTopics.includes(topicId)
          ? [...prev.completedTopics, topicId]
          : prev.completedTopics;
      return {
        ...prev,
        completedTopicSteps: { ...prev.completedTopicSteps, [topicId]: nextSteps },
        completedTopics: nextCompleted,
      };
    });
  }, []);

  const markLabComplete = useCallback((labId: number) => {
    setProgress((prev) => {
      if (prev.completedLabs.includes(labId)) return prev;
      return { ...prev, completedLabs: [...prev.completedLabs, labId] };
    });
  }, []);

  const saveExamDraft = useCallback((draft: K8sExamDraft) => {
    setProgress((prev) => ({
      ...prev,
      examDrafts: { ...prev.examDrafts, [draft.scenarioId]: draft },
    }));
  }, []);

  const recordExamAttempt = useCallback((attempt: K8sExamAttempt) => {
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

  return {
    progress,
    toggleTheme,
    markTopicStep,
    markLabComplete,
    saveExamDraft,
    recordExamAttempt,
  };
}
