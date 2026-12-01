import type { ExamScenario } from '../../types/protocol';
import { EXAM_CORE_AND_SEC } from './examCoreAndSec';
import { EXAM_APP } from './examApp';

export const EXAM_SCENARIOS: ExamScenario[] = [
  ...EXAM_CORE_AND_SEC,
  ...EXAM_APP,
];

export const EXAM_BY_PROTOCOL: Record<string, ExamScenario[]> = EXAM_SCENARIOS.reduce(
  (acc, item) => {
    if (!acc[item.protocolId]) acc[item.protocolId] = [];
    acc[item.protocolId].push(item);
    return acc;
  },
  {} as Record<string, ExamScenario[]>
);
