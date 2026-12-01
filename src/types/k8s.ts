export type K8sCategory =
  | 'control-plane'
  | 'workloads'
  | 'networking'
  | 'storage-security';

export type K8sNodeKind =
  | 'kubectl'
  | 'apiserver'
  | 'etcd'
  | 'scheduler'
  | 'controller'
  | 'node'
  | 'pod'
  | 'service'
  | 'ingress'
  | 'coredns'
  | 'storage'
  | 'metrics'
  | 'registry'
  | 'client';

export type K8sMessageColor =
  | 'api'
  | 'etcd'
  | 'watch'
  | 'traffic'
  | 'dns'
  | 'schedule'
  | 'storage'
  | 'security'
  | 'alert';

export interface K8sTopologyNode {
  id: string;
  label: string;
  sublabel?: string;
  kind: K8sNodeKind;
  x: number;
  y: number;
}

export interface K8sTopologyLink {
  from: string;
  to: string;
  style?: 'solid' | 'dashed';
}

export interface K8sYamlField {
  name: string;
  value: string;
  description?: string;
  lineStart: number; // 1-based inclusive
  lineEnd: number; // 1-based inclusive
}

export interface K8sYamlSection {
  id: string;
  name: string;
  summary: string;
  lineStart: number;
  lineEnd: number;
  fields: K8sYamlField[];
}

export interface K8sStepMessage {
  id: string;
  name: string;
  timestamp: string;
  fromNode: string;
  toNode: string;
  path: string[];
  color: K8sMessageColor;
  summary: string;
  apiEndpoint: string;
  kubectlCmd: string;
  yaml: string;
  sections: K8sYamlSection[];
}

export interface K8sLessonStep {
  id: string;
  title: string;
  description: string;
  keyPoints: Array<{ label: string; value: string }>;
  messages: K8sStepMessage[];
}

export interface K8sTopicOverview {
  summary: string;
  layer: string;
  apiGroup: string;
  keyComponents: string[];
  bestPractices: string[];
  docsLinks: Array<{ title: string; url: string }>;
}

export interface K8sTopicDef {
  id: string;
  name: string;
  fullName: string;
  subtitle: string;
  category: K8sCategory;
  badge: string;
  nodes: K8sTopologyNode[];
  links: K8sTopologyLink[];
  steps: K8sLessonStep[];
  overview: K8sTopicOverview;
}

export type K8sLabId =
  | 'deployment-rollout'
  | 'scheduler-scoring'
  | 'probes-endpoints'
  | 'hpa-autoscale'
  | 'netpol-firewall'
  | 'rbac-cani'
  | 'qos-oom'
  | 'etcd-quorum'
  | 'ingress-canary'
  | 'troubleshoot-clinic';

export interface K8sQuizItem {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface K8sLabDef {
  id: number;
  labId: K8sLabId;
  unit: string;
  title: string;
  subtitle: string;
  duration: string;
  objectives: string[];
  concepts: Array<{ heading: string; body: string; tip?: string }>;
  labHint: string;
  quiz: K8sQuizItem[];
}

export interface K8sExamExpectedMsg {
  type: string;
  from: string;
  to: string;
}

export interface K8sExamScenario {
  id: string;
  topicId: string;
  title: string;
  difficulty: '基礎' | '進階' | '實戰';
  goal: string;
  context: string;
  nodes: K8sTopologyNode[];
  expectedLinks: Array<{ from: string; to: string }>;
  availableMessageTypes: string[];
  expectedMessages: K8sExamExpectedMsg[];
  hint: string;
  explanation: string;
}

export interface K8sExamUserMsg {
  id: string;
  type: string;
  from: string;
  to: string;
}

export interface K8sExamDraft {
  scenarioId: string;
  links: Array<{ from: string; to: string }>;
  messages: K8sExamUserMsg[];
  updatedAt: number;
}

export interface K8sExamAttempt {
  scenarioId: string;
  topicId: string;
  passed: boolean;
  score: number;
  timestamp: number;
}

export interface K8sUserProgress {
  theme: 'dark' | 'light';
  completedTopicSteps: Record<string, string[]>;
  completedTopics: string[];
  completedLabs: number[];
  examDrafts: Record<string, K8sExamDraft>;
  examAttempts: K8sExamAttempt[];
  passedScenarios: string[];
}
