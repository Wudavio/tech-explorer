import type { K8sCategory, K8sTopicDef } from '../../types/k8s';
import { CONTROL_PLANE_TOPICS } from './controlPlaneTopics';
import { WORKLOAD_TOPICS } from './workloadTopics';
import { NETWORKING_TOPICS } from './networkingTopics';
import { STORAGE_SECURITY_TOPICS } from './storageSecurityTopics';

export const ALL_K8S_TOPICS: K8sTopicDef[] = [
  ...CONTROL_PLANE_TOPICS,
  ...WORKLOAD_TOPICS,
  ...NETWORKING_TOPICS,
  ...STORAGE_SECURITY_TOPICS,
];

export const K8S_TOPIC_MAP: Record<string, K8sTopicDef> = Object.fromEntries(
  ALL_K8S_TOPICS.map((t) => [t.id, t])
);

export const K8S_CATEGORY_META: Record<
  K8sCategory,
  { id: K8sCategory; label: string; description: string }
> = {
  'control-plane': {
    id: 'control-plane',
    label: '控制平面與架構',
    description: 'API Server、etcd Raft、Scheduler、Controller 迴圈與 kubelet',
  },
  workloads: {
    id: 'workloads',
    label: '工作負載與調度',
    description: 'Pod 生命週期、Deployment、StatefulSet、DaemonSet、Job 與 HPA',
  },
  networking: {
    id: 'networking',
    label: '網路與流量路由',
    description: 'CNI、Service/kube-proxy、Ingress/Gateway、CoreDNS 與 NetworkPolicy',
  },
  'storage-security': {
    id: 'storage-security',
    label: '儲存、安全與除錯',
    description: 'PV/PVC/CSI、ConfigMap/Secret、RBAC、探針 QoS 與除錯 SOP',
  },
};
