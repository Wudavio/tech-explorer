import type { K8sTopicDef } from '../../types/k8s';
import { buildYamlWithSections } from './yamlHelper';

const mArch1 = buildYamlWithSections([
  {
    id: 'header',
    name: 'API Version & Kind',
    summary: 'apps/v1 Deployment',
    entries: [
      { field: 'apiVersion', value: 'apps/v1', description: 'K8s API 群組與版本', lines: ['apiVersion: apps/v1', 'kind: Deployment'] },
      { field: 'metadata', value: 'web-app (ns: prod)', description: '資源名稱與命名空間', lines: ['metadata:', '  name: web-app', '  namespace: prod'] },
    ],
  },
  {
    id: 'spec',
    name: 'Desired State (spec)',
    summary: '3 replicas nginx:1.27',
    entries: [
      { field: 'replicas', value: '3', description: '宣告期望維持 3 個副本', lines: ['spec:', '  replicas: 3', '  selector:', '    matchLabels:', '      app: web'] },
      { field: 'containers', value: 'nginx:1.27-alpine', description: '容器映像檔與連接埠', lines: ['  template:', '    metadata:', '      labels:', '        app: web', '    spec:', '      containers:', '        - name: web', '          image: nginx:1.27-alpine'] },
    ],
  },
]);

const mArch2 = buildYamlWithSections([
  {
    id: 'etcd',
    name: 'etcd Key-Value Record',
    summary: '/registry/deployments/prod/web-app',
    entries: [
      { field: 'etcd Key', value: '/registry/deployments/prod/web-app', description: 'etcd 階層儲存鍵值路徑', lines: ['# etcd key: /registry/deployments/prod/web-app', 'resourceVersion: "48219"'] },
      { field: 'uid', value: '8f3a1c02-9a12-4b88-a021', description: '全域唯一識別碼', lines: ['uid: 8f3a1c02-9a12-4b88-a021', 'generation: 1'] },
    ],
  },
]);

const mArch3 = buildYamlWithSections([
  {
    id: 'binding',
    name: 'Pod Binding',
    summary: 'web-app-7d9f → worker-02',
    entries: [
      { field: 'target.name', value: 'worker-02', description: 'Scheduler 選定的目標節點', lines: ['apiVersion: v1', 'kind: Binding', 'metadata:', '  name: web-app-7d9f', 'target:', '  kind: Node', '  name: worker-02'] },
    ],
  },
]);

const mArch3Pod = buildYamlWithSections([
  {
    id: 'pod',
    name: 'Pending Pod',
    summary: 'web-app-7d9f (nodeName 尚未指派)',
    entries: [
      { field: 'ownerReferences', value: 'ReplicaSet web-app-7d9f', description: 'ReplicaSet Controller 建立並擁有此 Pod', lines: ['apiVersion: v1', 'kind: Pod', 'metadata:', '  name: web-app-7d9f-x2k8p', '  ownerReferences:', '    - kind: ReplicaSet', '      name: web-app-7d9f'] },
      { field: 'spec.nodeName', value: '(empty)', description: '尚未排程，等待 kube-scheduler 指派節點', lines: ['spec:', '  nodeName: ""', 'status:', '  phase: Pending'] },
    ],
  },
]);

const mArch4 = buildYamlWithSections([
  {
    id: 'status',
    name: 'Observed Status',
    summary: 'Ready = True (10.244.2.14)',
    entries: [
      { field: 'phase', value: 'Running', description: 'kubelet 回報 Pod 已成功啟動', lines: ['status:', '  phase: Running', '  hostIP: 192.168.10.22', '  podIP: 10.244.2.14'] },
      { field: 'conditions', value: 'Ready=True', description: '通過探針就緒檢查', lines: ['  conditions:', '    - type: Ready', '      status: "True"'] },
    ],
  },
]);

const mSimple = (title: string, lines: string[], summary: string) =>
  buildYamlWithSections([
    {
      id: 'main',
      name: title,
      summary,
      entries: lines.map((l, idx) => ({
        field: l.split(':')[0]?.trim() || `line-${idx + 1}`,
        value: l.split(':').slice(1).join(':').trim() || l,
        lines: [l],
      })),
    },
  ]);

export const CONTROL_PLANE_TOPICS: K8sTopicDef[] = [
  {
    id: 'k8s-architecture',
    name: 'K8s 整體架構',
    fullName: 'Kubernetes Control Plane & Worker Node Architecture',
    subtitle: 'kubectl apply 到 Pod Running 的完整旅程',
    category: 'control-plane',
    badge: 'Core',
    nodes: [
      { id: 'kubectl', label: 'kubectl CLI', sublabel: '開發者終端', kind: 'kubectl', x: -2.6, y: 0.4 },
      { id: 'api', label: 'kube-apiserver', sublabel: '唯一入口', kind: 'apiserver', x: -0.6, y: 0.1 },
      { id: 'etcd', label: 'etcd', sublabel: '叢集狀態庫', kind: 'etcd', x: -0.6, y: -1.1 },
      { id: 'ctrl', label: 'Controller Manager', sublabel: '協調迴圈', kind: 'controller', x: 0.9, y: -0.9 },
      { id: 'sched', label: 'kube-scheduler', sublabel: '節點排程器', kind: 'scheduler', x: 0.9, y: 0.9 },
      { id: 'node', label: 'Worker Node', sublabel: 'kubelet + CRI', kind: 'node', x: 2.6, y: 0.1 },
    ],
    links: [
      { from: 'kubectl', to: 'api', style: 'solid' },
      { from: 'api', to: 'etcd', style: 'solid' },
      { from: 'api', to: 'ctrl', style: 'dashed' },
      { from: 'api', to: 'sched', style: 'dashed' },
      { from: 'api', to: 'node', style: 'solid' },
    ],
    steps: [
      {
        id: 'arch-1',
        title: '1. kubectl 送出宣告式 YAML 至 kube-apiserver',
        description:
          '執行 kubectl apply -f deploy.yaml 時，CLI 會將 YAML 轉成 JSON，透過 HTTPS REST API 送往 kube-apiserver。在 Kubernetes 中，所有元件都只與 apiserver 溝通，絕不直接連線 etcd。',
        keyPoints: [
          { label: '設計核心', value: '宣告式 API（只描述想要什麼結果）' },
          { label: '驗證流程', value: 'AuthN → AuthZ (RBAC) → Admission Control' },
        ],
        messages: [
          {
            id: 'arch-m1',
            name: 'POST /apis/apps/v1/deployments',
            timestamp: '0.000s',
            fromNode: 'kubectl',
            toNode: 'api',
            path: ['kubectl', 'api'],
            color: 'api',
            summary: '送出 Deployment 期望狀態 (replicas=3)',
            apiEndpoint: 'POST /apis/apps/v1/namespaces/prod/deployments',
            kubectlCmd: 'kubectl apply -f deploy.yaml -n prod',
            ...mArch1,
          },
        ],
      },
      {
        id: 'arch-2',
        title: '2. apiserver 寫入 etcd 並通知 Watch 監聽者',
        description:
          'kube-apiserver 驗證結構無誤後，將 Deployment 寫入分散式鍵值資料庫 etcd 持久化，並透過長連線 Watch 機制主動推送事件給 Controller Manager 與 Scheduler。',
        keyPoints: [
          { label: 'etcd 職責', value: '整個叢集唯一的 Single Source of Truth' },
          { label: '事件驅動', value: 'Informer / List-Watch 取代頻繁輪詢' },
        ],
        messages: [
          {
            id: 'arch-m2',
            name: 'Write Deployment → etcd',
            timestamp: '0.014s',
            fromNode: 'api',
            toNode: 'etcd',
            path: ['api', 'etcd'],
            color: 'etcd',
            summary: '持久化 Deployment 並產生新 resourceVersion',
            apiEndpoint: 'gRPC etcdserverpb.KV/Put',
            kubectlCmd: 'kubectl get deploy web-app -n prod -o yaml',
            ...mArch2,
          },
        ],
      },
      {
        id: 'arch-3',
        title: '3. Controller 建立 Pod，Scheduler 指派節點',
        description:
          'Deployment Controller 看到新物件後建立 ReplicaSet，ReplicaSet Controller 再依 replicas 建立 3 個 nodeName 空白的 Pod；kube-scheduler 監聽發現未排程的 Pod，經過濾與計分選出 worker-02 並寫回 Binding。',
        keyPoints: [
          { label: 'Controller', value: 'Deployment Ctrl 建 ReplicaSet → ReplicaSet Ctrl 建 Pending Pod' },
          { label: 'Scheduler', value: '選出最佳節點填入 spec.nodeName' },
        ],
        messages: [
          {
            id: 'arch-m3',
            name: 'Watch Event → Controller & Scheduler',
            timestamp: '0.032s',
            fromNode: 'ctrl',
            toNode: 'api',
            path: ['ctrl', 'api'],
            color: 'watch',
            summary: 'Controller 依期望副本數產出 3 個 Pending Pods',
            apiEndpoint: 'POST /api/v1/namespaces/prod/pods',
            kubectlCmd: 'kubectl get rs,pods -n prod',
            ...mArch3Pod,
          },
          {
            id: 'arch-m4',
            name: 'Bind Pod → worker-02',
            timestamp: '0.048s',
            fromNode: 'sched',
            toNode: 'api',
            path: ['sched', 'api'],
            color: 'schedule',
            summary: 'Scheduler 將 Pod 綁定至合適的 Worker Node',
            apiEndpoint: 'POST /api/v1/namespaces/prod/pods/web-app-7d9f/binding',
            kubectlCmd: 'kubectl get pods -o wide -n prod',
            ...mArch3,
          },
        ],
      },
      {
        id: 'arch-4',
        title: '4. kubelet 透過 CRI 拉取映像並啟動容器',
        description:
          'worker-02 上的 kubelet 透過 Watch 得知有新 Pod 指派給自己，立即呼叫 CRI（containerd）拉取 nginx 映像、CNI 配置 Pod IP，並持續將 Running 狀態回報給 apiserver。',
        keyPoints: [
          { label: 'CRI', value: 'containerd / CRI-O 啟動容器進程' },
          { label: 'CNI', value: 'Calico / Cilium 分配 Pod IP' },
        ],
        messages: [
          {
            id: 'arch-m5',
            name: 'Pod Ready (Running)',
            timestamp: '0.180s',
            fromNode: 'node',
            toNode: 'api',
            path: ['node', 'api'],
            color: 'traffic',
            summary: 'kubelet 回報容器已啟動並通過就緒探針',
            apiEndpoint: 'PATCH /api/v1/namespaces/prod/pods/web-app-7d9f/status',
            kubectlCmd: 'kubectl describe pod web-app-7d9f -n prod',
            ...mArch4,
          },
        ],
      },
    ],
    overview: {
      summary:
        'Kubernetes 採用以 kube-apiserver 為中心樞紐的「鬆耦合、事件驅動、宣告式」架構。所有控制平面元件皆透過 Watch 監聽 etcd 中的資源變化，並透過控制迴圈持續將現實狀態（Status）推向期望狀態（Spec）。',
      layer: 'Control Plane + Worker Node 全貌',
      apiGroup: 'core/v1, apps/v1',
      keyComponents: ['kube-apiserver', 'etcd', 'kube-scheduler', 'kube-controller-manager', 'kubelet'],
      bestPractices: ['所有組態一律使用宣告式 YAML 版控（GitOps）', '避免直接對線上資源做不可追蹤的臨時修改'],
      docsLinks: [
        { title: 'Kubernetes Architecture', url: 'https://kubernetes.io/docs/concepts/architecture/' },
      ],
    },
  },
  {
    id: 'apiserver-etcd',
    name: 'API Server & etcd',
    fullName: 'kube-apiserver Admission Pipeline & etcd Watch',
    subtitle: '請求認證、準入控制與資源版本樂觀鎖',
    category: 'control-plane',
    badge: 'Control Plane',
    nodes: [
      { id: 'kubectl', label: 'Client / Controller', kind: 'kubectl', x: -2.4, y: 0.4 },
      { id: 'api', label: 'kube-apiserver', sublabel: 'AuthN/AuthZ/Mutate', kind: 'apiserver', x: 0.0, y: 0.1 },
      { id: 'etcd', label: 'etcd 資料庫', sublabel: 'MVCC + Raft', kind: 'etcd', x: 2.4, y: -0.3 },
    ],
    links: [
      { from: 'kubectl', to: 'api', style: 'solid' },
      { from: 'api', to: 'etcd', style: 'solid' },
    ],
    steps: [
      {
        id: 'api-1',
        title: '1. Authentication & Authorization (RBAC)',
        description:
          '每個送進 kube-apiserver 的 HTTPS 請求，必須先通過身份驗證（X.509 憑證、OIDC 或 ServiceAccount Token）與 RBAC 權限檢查，否則回傳 401/403。',
        keyPoints: [
          { label: 'AuthN', value: '確認「你是誰」' },
          { label: 'AuthZ', value: '確認「能不能對某 Namespace 資源做這動作」' },
        ],
        messages: [
          {
            id: 'api-m1',
            name: 'HTTPS Request + Bearer Token',
            timestamp: '0.000s',
            fromNode: 'kubectl',
            toNode: 'api',
            path: ['kubectl', 'api'],
            color: 'security',
            summary: '驗證憑證與 RBAC 權限放行請求',
            apiEndpoint: 'POST /api/v1/namespaces/default/pods',
            kubectlCmd: 'kubectl auth can-i create pods',
            ...mSimple('Request Auth Context', ['user: system:serviceaccount:prod:deployer', 'verb: create', 'resource: pods', 'namespace: prod'], 'RBAC 允許建立 Pod'),
          },
        ],
      },
      {
        id: 'api-2',
        title: '2. Mutating & Validating Admission Webhooks',
        description:
          '通過 RBAC 後，Mutating Webhook 可自動替 Pod 注入 Sidecar（如 Istio proxy）或預設資源限制；接著 Validating Webhook（如 Kyverno/OPA）檢查是否符合安全規範。',
        keyPoints: [
          { label: 'Mutating', value: '自動修改/注入（如 Sidecar、預設值）' },
          { label: 'Validating', value: '只讀審查（如禁止 latest 標籤或特權容器）' },
        ],
        messages: [
          {
            id: 'api-m2',
            name: 'Admission Mutate + Validate',
            timestamp: '0.008s',
            fromNode: 'api',
            toNode: 'api',
            path: ['api'],
            color: 'api',
            summary: '執行準入控制外掛與策略檢查',
            apiEndpoint: 'admission.k8s.io/v1 AdmissionReview',
            kubectlCmd: 'kubectl get validatingwebhookconfigurations',
            ...mSimple('AdmissionReview', ['apiVersion: admission.k8s.io/v1', 'kind: AdmissionReview', 'allowed: true', 'injectedSidecar: istio-proxy'], '通過策略審查並自動補齊預設欄位'),
          },
        ],
      },
      {
        id: 'api-3',
        title: '3. etcd MVCC 寫入與 Optimistic Concurrency (409 Conflict)',
        description:
          '寫入 etcd 時會分配遞增的 resourceVersion。如果兩個 Controller 同時修改同一份物件，後寫入者因攜帶舊的 resourceVersion 會收到 409 Conflict，確保資料不被默默覆蓋。',
        keyPoints: [
          { label: '樂觀鎖', value: 'metadata.resourceVersion 比對' },
          { label: 'Watch 壓縮', value: 'apiserver 快取降低 etcd 讀取壓力' },
        ],
        messages: [
          {
            id: 'api-m3',
            name: 'etcd CAS Put (resourceVersion)',
            timestamp: '0.015s',
            fromNode: 'api',
            toNode: 'etcd',
            path: ['api', 'etcd'],
            color: 'etcd',
            summary: '原子寫入並推進全域 Revision 編號',
            apiEndpoint: 'etcdserverpb.KV/Txn (Compare resourceVersion)',
            kubectlCmd: 'kubectl get pod my-pod -o jsonpath="{.metadata.resourceVersion}"',
            ...mSimple('MVCC Revision', ['metadata:', '  name: my-pod', '  resourceVersion: "59201"', '  generation: 2'], 'CAS 比較並交換成功'),
          },
        ],
      },
      {
        id: 'api-4',
        title: '4. Informer Watch 長連線推播更新',
        description:
          'Controller 啟動時執行一次 List 加上 ?watch=true&resourceVersion=59201 建立 HTTP/2 串流，之後有任何異動 apiserver 都會即時推送 ADDED / MODIFIED / DELETED 事件。',
        keyPoints: [
          { label: 'Watch 機制', value: '長連線串流（HTTP/1.1 chunked 或 HTTP/2 stream）' },
        ],
        messages: [
          {
            id: 'api-m4',
            name: 'Watch Stream (MODIFIED)',
            timestamp: '0.025s',
            fromNode: 'api',
            toNode: 'kubectl',
            path: ['api', 'kubectl'],
            color: 'watch',
            summary: '即時推送資源變更事件至監聽客戶端',
            apiEndpoint: 'GET /api/v1/pods?watch=true&resourceVersion=59201',
            kubectlCmd: 'kubectl get pods --watch',
            ...mSimple('Watch Event', ['type: MODIFIED', 'object:', '  metadata:', '    name: my-pod', '    resourceVersion: "59202"'], 'Watch 推送即時變更'),
          },
        ],
      },
    ],
    overview: {
      summary:
        'kube-apiserver 是 Kubernetes 控制平面的唯一閘道，負責請求驗證、準入控制流水線、API 版本轉換以及作為 etcd 前端的快取與 Watch 分發樞紐。',
      layer: 'Control Plane 核心介面',
      apiGroup: 'apiserver.k8s.io / admission.k8s.io',
      keyComponents: ['kube-apiserver', 'etcd', 'Admission Webhooks'],
      bestPractices: ['高可用叢集應部署至少 3 個 apiserver 與 3 或 5 個 etcd 節點', '對 etcd 啟用 Encryption at Rest 保護 Secret'],
      docsLinks: [
        { title: 'Kubernetes API Server', url: 'https://kubernetes.io/docs/concepts/overview/components/#kube-apiserver' },
      ],
    },
  },
  {
    id: 'scheduler',
    name: 'kube-scheduler',
    fullName: 'Kubernetes Pod Scheduling Pipeline',
    subtitle: '過濾 (Filtering) 與計分 (Scoring) 選出最佳節點',
    category: 'control-plane',
    badge: 'Scheduling',
    nodes: [
      { id: 'api', label: 'kube-apiserver', kind: 'apiserver', x: -2.4, y: 0.3 },
      { id: 'sched', label: 'kube-scheduler', kind: 'scheduler', x: 0.0, y: 0.1 },
      { id: 'n1', label: 'Node A (滿載)', sublabel: 'CPU 95%', kind: 'node', x: 2.3, y: -0.9 },
      { id: 'n2', label: 'Node B (最佳)', sublabel: 'CPU 25%', kind: 'node', x: 2.3, y: 0.8 },
    ],
    links: [
      { from: 'api', to: 'sched', style: 'solid' },
      { from: 'sched', to: 'n1', style: 'dashed' },
      { from: 'sched', to: 'n2', style: 'dashed' },
    ],
    steps: [
      {
        id: 'sch-1',
        title: '1. Watch 到 spec.nodeName 為空的 Pending Pod',
        description:
          '任何新建的 Pod 若尚未指定 nodeName，都會被放進 Scheduler 的 Scheduling Queue 等待處理。',
        keyPoints: [
          { label: '觸發條件', value: 'Pod spec.nodeName == ""' },
          { label: '資源需求', value: 'requests: cpu=500m, memory=512Mi' },
        ],
        messages: [
          {
            id: 'sch-m1',
            name: 'Unscheduled Pod Event',
            timestamp: '0.000s',
            fromNode: 'api',
            toNode: 'sched',
            path: ['api', 'sched'],
            color: 'watch',
            summary: '通知排程器有待分配節點的 Pending Pod',
            apiEndpoint: 'WATCH /api/v1/pods?fieldSelector=spec.nodeName=',
            kubectlCmd: 'kubectl get pods --field-selector=status.phase=Pending',
            ...mSimple('Pod Resource Requests', ['resources:', '  requests:', '    cpu: "500m"', '    memory: "512Mi"'], '排程器依據 requests（而非 limits）扣除節點可用容量'),
          },
        ],
      },
      {
        id: 'sch-2',
        title: '2. Filtering（預選過濾）：淘汰不符合硬性條件的節點',
        description:
          'Scheduler 逐一檢查所有節點：Node A 剩餘 CPU 不足 500m 或帶有未容忍的 Taint，因此在 Filter 階段直接淘汰；Node B 通過全部硬性篩選。',
        keyPoints: [
          { label: '常見 Filter', value: 'NodeResourcesFit, TaintToleration, NodeAffinity, VolumeBinding' },
          { label: '全部淘汰結果', value: 'Pod 維持 Pending（FailedScheduling 事件）' },
        ],
        messages: [
          {
            id: 'sch-m2',
            name: 'Filter Nodes (Node A ✗, Node B ✓)',
            timestamp: '0.005s',
            fromNode: 'sched',
            toNode: 'n1',
            path: ['sched', 'n1'],
            color: 'alert',
            summary: 'Node A 因剩餘資源不足在 Filtering 階段被淘汰',
            apiEndpoint: 'Scheduler Framework: Filter Extension Point',
            kubectlCmd: 'kubectl describe pod pending-pod',
            ...mSimple('Filter Result', ['node-a: Insufficient cpu (available 100m < 500m)', 'node-b: Passed all filters'], 'Filtering 決定「哪些節點能跑」'),
          },
        ],
      },
      {
        id: 'sch-3',
        title: '3. Scoring（優選計分）：挑出分數最高的最佳節點',
        description:
          '對通過 Filter 的候選節點依多項指標加權計分（例如 LeastAllocated 資源均衡度、ImageLocality 是否已快取映像檔、TopologySpread 跨可用區分散度），選出最高分的 Node B。',
        keyPoints: [
          { label: '計分項目', value: 'ImageLocality + LeastAllocated + PodTopologySpread' },
        ],
        messages: [
          {
            id: 'sch-m3',
            name: 'Score Candidates → Node B (92 pts)',
            timestamp: '0.009s',
            fromNode: 'sched',
            toNode: 'n2',
            path: ['sched', 'n2'],
            color: 'schedule',
            summary: 'Node B 因負載低且已有本地映像快取獲得最高分',
            apiEndpoint: 'Scheduler Framework: Score Extension Point',
            kubectlCmd: 'kubectl top nodes',
            ...mSimple('Scoring Breakdown', ['node-b:', '  LeastAllocated: 88', '  ImageLocality: 100', '  finalScore: 92 (Winner)'], 'Scoring 決定「哪個節點最適合」'),
          },
        ],
      },
      {
        id: 'sch-4',
        title: '4. Binding 寫回 apiserver，交棒 kubelet 啟動',
        description:
          'Scheduler 發送 Binding 請求將 spec.nodeName 設為 node-b；之後 Scheduler 的工作即告完成，改由 node-b 上的 kubelet 接手拉映像啟動容器。',
        keyPoints: [{ label: '注意', value: 'Scheduler 只負責一次性分配，不負責事後搬遷已運行 Pod' }],
        messages: [
          {
            id: 'sch-m4',
            name: 'POST /binding → node-b',
            timestamp: '0.014s',
            fromNode: 'sched',
            toNode: 'api',
            path: ['sched', 'api'],
            color: 'api',
            summary: '將 Pod 正式綁定至 node-b',
            apiEndpoint: 'POST /api/v1/namespaces/prod/pods/api-pod/binding',
            kubectlCmd: 'kubectl get pod api-pod -o wide',
            ...mSimple('Binding', ['kind: Binding', 'metadata:', '  name: api-pod', 'target:', '  name: node-b'], '寫入 spec.nodeName: node-b'),
          },
        ],
      },
    ],
    overview: {
      summary:
        'kube-scheduler 透過「Scheduling Queue → Filtering（淘汰不合條件節點）→ Scoring（替可行節點打分數）→ Binding」四階段架構，決定每個新 Pod 最適合落在叢集哪一台 Node 上。',
      layer: 'Control Plane 排程引擎',
      apiGroup: 'kubescheduler.config.k8s.io/v1',
      keyComponents: ['kube-scheduler', 'Filter Plugins', 'Score Plugins'],
      bestPractices: ['務必為每個容器設定合理的 resources.requests', '使用 topologySpreadConstraints 確保高可用分散在多台主機或可用區'],
      docsLinks: [
        { title: 'Kubernetes Scheduler', url: 'https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/' },
      ],
    },
  },
  {
    id: 'controller-loop',
    name: 'Controller 協調迴圈',
    fullName: 'Reconciliation Loop & Level-Triggered Control',
    subtitle: 'Observe → Diff → Act 永不停止的自我修復機制',
    category: 'control-plane',
    badge: 'Control Loop',
    nodes: [
      { id: 'ctrl', label: 'Controller Manager', sublabel: 'Reconcile Loop', kind: 'controller', x: -2.4, y: 0.3 },
      { id: 'api', label: 'kube-apiserver', kind: 'apiserver', x: 0.0, y: 0.1 },
      { id: 'node', label: 'Worker Node', sublabel: 'Pod-1 / Pod-2', kind: 'node', x: 2.4, y: -0.3 },
    ],
    links: [
      { from: 'ctrl', to: 'api', style: 'solid' },
      { from: 'api', to: 'node', style: 'solid' },
    ],
    steps: [
      {
        id: 'ctrl-1',
        title: '1. Observe：比對期望狀態 (Spec) 與目前狀態 (Status)',
        description:
          'ReplicaSet Controller 比對 ReplicaSet 的 spec.replicas=3 與目前實際 Pod 數，發現已有 3 個 Running Pod；一切符合期望時 Reconcile 立即結束。',
        keyPoints: [
          { label: 'Level-Triggered', value: '依據當前完整狀態比對，不怕漏掉單次事件' },
        ],
        messages: [
          {
            id: 'ctrl-m1',
            name: 'Observe: Desired(3) == Actual(3)',
            timestamp: '0.000s',
            fromNode: 'ctrl',
            toNode: 'api',
            path: ['ctrl', 'api'],
            color: 'watch',
            summary: '從 Informer 快取檢查目前副本數符合期望',
            apiEndpoint: 'Informer Local Cache Read',
            kubectlCmd: 'kubectl get rs',
            ...mSimple('Reconcile Check', ['desiredReplicas: 3', 'currentReadyReplicas: 3', 'action: No-op'], '狀態一致，維持穩定'),
          },
        ],
      },
      {
        id: 'ctrl-2',
        title: '2. 故障發生：某台節點上的 Pod 意外被刪除或當機',
        description:
          '假設執行了 kubectl delete pod web-2，或者節點斷電；etcd 更新該 Pod 狀態為 Terminating/刪除，apiserver 立即通知 Controller。',
        keyPoints: [{ label: '偏差產生', value: 'Desired=3, Actual=2 (-1)' }],
        messages: [
          {
            id: 'ctrl-m2',
            name: 'Watch Event: Pod Deleted (Actual=2)',
            timestamp: '0.020s',
            fromNode: 'node',
            toNode: 'ctrl',
            path: ['node', 'api', 'ctrl'],
            color: 'alert',
            summary: 'Pod-2 消失，觸發 Controller 重新排入 Workqueue',
            apiEndpoint: 'WATCH Event: DELETED Pod web-2',
            kubectlCmd: 'kubectl get events --sort-by=.lastTimestamp',
            ...mSimple('Drift Detected', ['desiredReplicas: 3', 'actualReplicas: 2', 'delta: -1'], '偵測到實際狀態落後期望狀態'),
          },
        ],
      },
      {
        id: 'ctrl-3',
        title: '3. Act：Controller 自動補建新 Pod 恢復 3 個副本',
        description:
          'Reconcile 函式計算差值為 -1，立即呼叫 apiserver 建立一個新的替補 Pod，實現 Kubernetes 最知名的「自我修復（Self-Healing）」能力。',
        keyPoints: [{ label: '冪等性', value: '無論重試多少次，結果都收斂到剛好 3 個' }],
        messages: [
          {
            id: 'ctrl-m3',
            name: 'Create Replacement Pod (Actual → 3)',
            timestamp: '0.035s',
            fromNode: 'ctrl',
            toNode: 'api',
            path: ['ctrl', 'api'],
            color: 'api',
            summary: '自動補建 1 個新 Pod 讓副本數恢復為 3',
            apiEndpoint: 'POST /api/v1/namespaces/prod/pods',
            kubectlCmd: 'kubectl get pods -w',
            ...mSimple('Self-Healing Action', ['action: CreatePod', 'ownerReferences:', '  kind: ReplicaSet', '  controller: true'], '透過 ownerReferences 關聯確保級聯刪除正確'),
          },
        ],
      },
    ],
    overview: {
      summary:
        'Kubernetes 並非靠一次性命令驅動，而是由數十個內建控制器（Deployment、ReplicaSet、Node、EndpointSlice 等）及自訂 Operator 不斷執行「觀察 → 比較差異 → 執行修正」控制迴圈來維持系統穩態。',
      layer: 'Control Plane 自動化核心',
      apiGroup: 'apps/v1, core/v1',
      keyComponents: ['kube-controller-manager', 'Informer', 'Workqueue', 'OwnerReferences'],
      bestPractices: ['利用 Operator Pattern 將領域維運知識寫進 Custom Resource + Controller'],
      docsLinks: [
        { title: 'Controllers', url: 'https://kubernetes.io/docs/concepts/architecture/controller/' },
      ],
    },
  },
  {
    id: 'kubelet-cri',
    name: 'kubelet & CRI',
    fullName: 'kubelet Node Agent, CRI & Container Runtime',
    subtitle: '單機 Pod 生命週期大管家與容器執行環境',
    category: 'control-plane',
    badge: 'Node Agent',
    nodes: [
      { id: 'api', label: 'kube-apiserver', kind: 'apiserver', x: -2.4, y: 0.3 },
      { id: 'node', label: 'kubelet', sublabel: 'Node Agent', kind: 'node', x: -0.2, y: 0.1 },
      { id: 'reg', label: 'Container Registry', sublabel: 'ghcr.io / DockerHub', kind: 'registry', x: 2.2, y: -0.8 },
      { id: 'pod', label: 'Pod Sandbox + App', sublabel: 'containerd + CNI', kind: 'pod', x: 2.2, y: 0.8 },
    ],
    links: [
      { from: 'api', to: 'node', style: 'solid' },
      { from: 'node', to: 'reg', style: 'dashed' },
      { from: 'node', to: 'pod', style: 'solid' },
    ],
    steps: [
      {
        id: 'kub-1',
        title: '1. kubelet 監聽只屬於本節點的 Pod 規格',
        description:
          '每台 Worker Node 上的 kubelet 只監聽 spec.nodeName == 本機名稱的 Pod。收到新 Pod 時，先建立獨立的 Linux cgroups 資源限制與掛載 Secret/ConfigMap 卷宗。',
        keyPoints: [
          { label: 'Watch 過濾', value: 'fieldSelector=spec.nodeName=worker-01' },
          { label: 'PodSync', value: 'PLEG (Pod Lifecycle Event Generator)' },
        ],
        messages: [
          {
            id: 'kub-m1',
            name: 'Pod Assigned to Node',
            timestamp: '0.000s',
            fromNode: 'api',
            toNode: 'node',
            path: ['api', 'node'],
            color: 'watch',
            summary: 'kubelet 接收到應在本機執行的 Pod Spec',
            apiEndpoint: 'WATCH /api/v1/pods?fieldSelector=spec.nodeName=worker-01',
            kubectlCmd: 'kubectl get nodes -o wide',
            ...mSimple('Node Pod Spec', ['nodeName: worker-01', 'containers:', '  - name: api', '    image: ghcr.io/demo/api:1.4'], '開始本機容器佈署流程'),
          },
        ],
      },
      {
        id: 'kub-2',
        title: '2. 透過 CRI (gRPC) 通知 containerd 拉取映像與建 Sandbox',
        description:
          'K8s 已將 Docker Engine 抽象化，改以 CRI (Container Runtime Interface) gRPC 呼叫 containerd：先建立持有共用的 Network Namespace（pause 容器 / Pod Sandbox），並交由 CNI 插件配置 Pod IP。',
        keyPoints: [
          { label: 'CRI 介面', value: 'RunPodSandbox → PullImage → CreateContainer → StartContainer' },
          { label: 'pause 容器', value: '持有整個 Pod 共用的 IP 與 Network Namespace' },
        ],
        messages: [
          {
            id: 'kub-m2',
            name: 'CRI RunPodSandbox (pause + CNI)',
            timestamp: '0.015s',
            fromNode: 'node',
            toNode: 'pod',
            path: ['node', 'pod'],
            color: 'traffic',
            summary: '先建立 pause 容器持有 Network Namespace，並呼叫 CNI 配置 Pod IP',
            apiEndpoint: 'CRI RuntimeService/RunPodSandbox',
            kubectlCmd: 'crictl pods',
            ...mSimple('Pod Sandbox', ['podSandbox: pause:3.10', 'networkNamespace: /var/run/netns/cni-a1b2', 'podIP: 10.244.1.28'], 'Sandbox 就緒後才開始拉映像與建立容器'),
          },
          {
            id: 'kub-m3',
            name: 'CRI PullImage → CreateContainer → StartContainer',
            timestamp: '0.060s',
            fromNode: 'node',
            toNode: 'reg',
            path: ['node', 'reg'],
            color: 'storage',
            summary: 'containerd 下載 OCI 映像層，再於 Sandbox 內建立並啟動 Init 與 App 容器',
            apiEndpoint: 'CRI ImageService/PullImage + RuntimeService/CreateContainer',
            kubectlCmd: 'crictl images && crictl ps',
            ...mSimple('CRI PullImage', ['image: ghcr.io/demo/api:1.4', 'imagePullPolicy: IfNotPresent'], '若權限不足會出現 ImagePullBackOff'),
          },
        ],
      },
      {
        id: 'kub-3',
        title: '3. kubelet 定期執行探針並回報 Node / Pod 狀態',
        description:
          'kubelet 在本機週期執行 livenessProbe、readinessProbe 與節點心跳（NodeLease，每 10 秒續約一次），確保控制平面精確掌握節點健康度。',
        keyPoints: [{ label: 'Node 心跳', value: '每 10s 更新 Lease；v1.32 起預設 50s（node-monitor-grace-period）未續約標記 Node NotReady/Unknown' }],
        messages: [
          {
            id: 'kub-m4',
            name: 'Node Lease + Pod Status Patch',
            timestamp: '0.100s',
            fromNode: 'node',
            toNode: 'api',
            path: ['node', 'api'],
            color: 'api',
            summary: '定期回報節點存活心跳與 Pod 容器就緒狀態',
            apiEndpoint: 'PUT /apis/coordination.k8s.io/v1/namespaces/kube-node-lease/leases/worker-01',
            kubectlCmd: 'kubectl get leases -n kube-node-lease',
            ...mSimple('NodeLease', ['kind: Lease', 'spec:', '  holderIdentity: worker-01', '  leaseDurationSeconds: 40'], '維持節點 Ready 狀態'),
          },
        ],
      },
    ],
    overview: {
      summary:
        'kubelet 是運行在每台節點上的關鍵代理程式（直接以 systemd 運作，而非跑在 Pod 裡）。它透過標準化的 CRI（如 containerd）、CNI 與 CSI 介面，把宣告式 Pod 真正轉換成運行中的 Linux 容器、網路與磁碟。',
      layer: 'Worker Node 執行代理',
      apiGroup: 'coordination.k8s.io/v1, core/v1',
      keyComponents: ['kubelet', 'containerd (CRI)', 'runc (OCI)', 'pause container'],
      bestPractices: ['避免使用 :latest 映像標籤，建議固定版本號或 SHA256 Digest', '為節點預留 kube-reserved / system-reserved CPU 與記憶體避免宿主管控進程餓死'],
      docsLinks: [
        { title: 'kubelet', url: 'https://kubernetes.io/docs/reference/command-line-tools-reference/kubelet/' },
      ],
    },
  },
  {
    id: 'etcd-raft',
    name: 'etcd & Raft 共識',
    fullName: 'etcd Distributed Key-Value Store & Raft Consensus',
    subtitle: 'Quorum 多數決容錯、Leader 選舉與備份還原',
    category: 'control-plane',
    badge: 'State Store',
    nodes: [
      { id: 'api', label: 'kube-apiserver', kind: 'apiserver', x: -2.5, y: 0.3 },
      { id: 'leader', label: 'etcd-1 (Leader)', sublabel: 'Term 4', kind: 'etcd', x: 0.0, y: 0.1 },
      { id: 'f1', label: 'etcd-2 (Follower)', kind: 'etcd', x: 2.3, y: -0.8 },
      { id: 'f2', label: 'etcd-3 (Follower)', kind: 'etcd', x: 2.3, y: 0.9 },
    ],
    links: [
      { from: 'api', to: 'leader', style: 'solid' },
      { from: 'leader', to: 'f1', style: 'solid' },
      { from: 'leader', to: 'f2', style: 'solid' },
    ],
    steps: [
      {
        id: 'etcd-1',
        title: '1. 所有寫入皆須經由 Raft Leader',
        description:
          'kube-apiserver 將更新請求送給 etcd 叢集；若連到 Follower 也會自動轉發至目前任期（Term）的 Raft Leader，由 Leader 賦予全域遞增索引號寫入預寫日誌（WAL）。',
        keyPoints: [
          { label: '通訊協定', value: 'gRPC over HTTP/2 + TLS (Port 2379/2380)' },
          { label: 'Quorum 公式', value: '⌊N/2⌋ + 1（3 節點需 2 票、5 節點需 3 票）' },
        ],
        messages: [
          {
            id: 'etcd-m1',
            name: 'Put /registry/secrets/prod/db',
            timestamp: '0.000s',
            fromNode: 'api',
            toNode: 'leader',
            path: ['api', 'leader'],
            color: 'api',
            summary: 'apiserver 要求寫入一筆資源狀態變更',
            apiEndpoint: 'etcdserverpb.KV/Put',
            kubectlCmd: 'etcdctl endpoint status --write-out=table',
            ...mSimple('Raft Log Append', ['term: 4', 'logIndex: 10842', 'key: /registry/secrets/prod/db'], 'Leader 寫入本地未提交日誌'),
          },
        ],
      },
      {
        id: 'etcd-2',
        title: '2. AppendEntries 複製日誌並取得 Quorum 多數同意',
        description:
          'Leader 平行發送 AppendEntries RPC 給 etcd-2 與 etcd-3。只要獲得至少 1 台 Follower 回應確認（加上自己共 2/3 超過半數 Quorum），即使另一台 Follower 當機，該筆寫入仍安全提交（Commit）。',
        keyPoints: [
          { label: '容錯數', value: '3 節點容忍壞 1 台；5 節點容忍壞 2 台' },
          { label: '為何不用偶數台', value: '4 節點 Quorum 也是 3，容錯跟 3 節點一樣都是 1 台！' },
        ],
        messages: [
          {
            id: 'etcd-m2',
            name: 'Raft AppendEntries → Followers',
            timestamp: '0.004s',
            fromNode: 'leader',
            toNode: 'f1',
            path: ['leader', 'f1'],
            color: 'etcd',
            summary: '複製日誌至多數 Follower 達成共識提交',
            apiEndpoint: 'raftpb.MsgApp (AppendEntries)',
            kubectlCmd: 'etcdctl member list',
            ...mSimple('Quorum Commit', ['clusterSize: 3', 'quorumRequired: 2', 'acksReceived: 2 (etcd-1, etcd-2)', 'committed: true'], '取得過半數確認後才回覆 apiserver 成功'),
          },
        ],
      },
      {
        id: 'etcd-3',
        title: '3. Snapshot 災難備份與腦裂防禦',
        description:
          '若網路分割讓某少數派分區只剩 1 台節點，它無法湊足 Quorum 便會自動進入唯讀/拒絕寫入狀態，徹底杜絕腦裂。定期執行 etcdctl snapshot save 是 CKA 考試與生產維運必備技能。',
        keyPoints: [{ label: '備份指令', value: 'etcdctl snapshot save /backup/etcd.db' }],
        messages: [
          {
            id: 'etcd-m3',
            name: 'Snapshot Backup (etcdctl)',
            timestamp: '0.030s',
            fromNode: 'leader',
            toNode: 'api',
            path: ['leader', 'api'],
            color: 'storage',
            summary: '建立一致性快照供叢集災難還原',
            apiEndpoint: 'etcdserverpb.Maintenance/Snapshot',
            kubectlCmd: 'ETCDCTL_API=3 etcdctl snapshot save snapshot.db',
            ...mSimple('Snapshot Status', ['hash: 4a81f02b', 'revision: 10842', 'totalSize: 18.4 MB'], '還原時須使用 etcdctl snapshot restore 並重新啟動靜態 Pod'),
          },
        ],
      },
    ],
    overview: {
      summary:
        'etcd 是基於 Raft 共識演算法的強一致性分散式鍵值資料庫，存放 Kubernetes 叢集的全部狀態。了解奇數節點 Quorum 多數決原則、磁碟 IOPS（建議 NVMe SSD）敏感性以及快照備份還原是維運高可用 K8s 的基石。',
      layer: 'Control Plane 持久化儲存層',
      apiGroup: 'etcdserverpb (Port 2379/2380)',
      keyComponents: ['Raft Leader/Follower', 'WAL + BoltDB', 'etcdctl snapshot'],
      bestPractices: ['生產環境一律使用 3 或 5 台奇數節點並搭配高速 SSD', '定時備份 Snapshot 並演練異機 Restore'],
      docsLinks: [
        { title: 'Operating etcd clusters for Kubernetes', url: 'https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/' },
      ],
    },
  },
];
