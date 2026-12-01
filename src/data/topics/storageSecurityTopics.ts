import type { K8sTopicDef } from '../../types/k8s';
import { buildYamlWithSections } from './yamlHelper';

const mYaml = (title: string, lines: string[], summary: string) =>
  buildYamlWithSections([
    {
      id: 'manifest',
      name: title,
      summary,
      entries: lines.map((l, idx) => ({
        field: l.split(':')[0]?.trim() || `item-${idx + 1}`,
        value: l.split(':').slice(1).join(':').trim() || l,
        lines: [l],
      })),
    },
  ]);

export const STORAGE_SECURITY_TOPICS: K8sTopicDef[] = [
  {
    id: 'pv-pvc-csi',
    name: 'PV / PVC 與 CSI 儲存',
    fullName: 'PersistentVolumes, StorageClass Dynamic Provisioning & CSI',
    subtitle: '動態佈建雲端硬碟、綁定狀態與 ReclaimPolicy 保留策略',
    category: 'storage-security',
    badge: 'storage.k8s.io',
    nodes: [
      { id: 'pod', label: 'App / DB Pod', kind: 'pod', x: -2.4, y: 0.4 },
      { id: 'api', label: 'PVC + StorageClass', kind: 'apiserver', x: -0.2, y: 0.1 },
      { id: 'csi', label: 'CSI Provisioner', kind: 'controller', x: 1.5, y: -0.8 },
      { id: 'disk', label: 'PV / 雲端磁碟', kind: 'storage', x: 2.5, y: 0.6 },
    ],
    links: [
      { from: 'pod', to: 'api', style: 'dashed' },
      { from: 'api', to: 'csi', style: 'solid' },
      { from: 'csi', to: 'disk', style: 'solid' },
      { from: 'pod', to: 'disk', style: 'solid' },
    ],
    steps: [
      {
        id: 'pv-1',
        title: '1. 開發者提交 PVC 申請容量，StorageClass 觸發動態佈建',
        description:
          '開發者不需要知道底層用的是 AWS EBS、GCP PD 還是 Ceph，只需建立 PVC（PersistentVolumeClaim）請求 20Gi ReadWriteOnce。CSI Provisioner 監聽到後自動向雲端 API 建立對應硬碟並生成 PV 物件與之 Bound 綁定。',
        keyPoints: [
          { label: 'AccessModes', value: 'RWO (單節點讀寫) / ROX (多唯讀) / RWX (多節點讀寫如 NFS)' },
          { label: 'WaitForFirstConsumer', value: '延遲到 Pod 決定好 Node AZ 再建磁碟，避免跨區無法掛載！' },
        ],
        messages: [
          {
            id: 'pv-m1',
            name: 'PVC Bound → CSI CreateVolume',
            timestamp: '0.000s',
            fromNode: 'api',
            toNode: 'csi',
            path: ['api', 'csi', 'disk'],
            color: 'storage',
            summary: 'StorageClass 動態建立底層磁碟並與 PVC 綁定',
            apiEndpoint: 'CSI Controller/CreateVolume',
            kubectlCmd: 'kubectl get sc,pv,pvc -A',
            ...mYaml('StorageClass & PVC', ['kind: StorageClass', 'metadata:', '  name: fast-ssd', 'provisioner: pd.csi.storage.gke.io', 'volumeBindingMode: WaitForFirstConsumer', 'reclaimPolicy: Retain'], '生產資料庫建議設 reclaimPolicy: Retain 防止誤刪 PVC 連帶毀掉磁碟'),
          },
        ],
      },
      {
        id: 'pv-2',
        title: '2. CSI NodePublishVolume 掛載進 Pod 指定路徑',
        description:
          'Pod 排程到節點後，external-attacher（CSI ControllerPublishVolume）先把雲端磁碟 Attach 到該節點，再由 CSI Node Plugin 執行 NodeStage / NodePublish 格式化並掛載進容器的 /var/lib/postgresql/data，確保資料永久保存不隨容器重啟消失。',
        keyPoints: [{ label: 'ReclaimPolicy', value: 'Retain（保留資料）vs Delete（隨 PVC 刪除）' }],
        messages: [
          {
            id: 'pv-m2',
            name: 'Mount PV → Pod /var/lib/data',
            timestamp: '0.045s',
            fromNode: 'disk',
            toNode: 'pod',
            path: ['disk', 'pod'],
            color: 'traffic',
            summary: '將已綁定的持久化磁碟掛載至容器檔案系統',
            apiEndpoint: 'CSI Node/NodePublishVolume',
            kubectlCmd: 'kubectl describe pvc db-data',
            ...mYaml('Pod VolumeMount', ['volumeMounts:', '  - name: db-vol', '    mountPath: /var/lib/postgresql/data', 'volumes:', '  - name: db-vol', '    persistentVolumeClaim:', '      claimName: db-data'], '資料庫檔案安全寫入持久化磁碟'),
          },
        ],
      },
    ],
    overview: {
      summary:
        'Kubernetes 以 PV（實體資源抽象）、PVC（使用申請單）與 StorageClass（動態佈建範本）將「應用程式」與「底層儲存供應商」解耦，並透過標準化 CSI 驅動跨雲持久化儲存。',
      layer: 'Storage 持久化管理',
      apiGroup: 'core/v1 (PV/PVC) + storage.k8s.io/v1 (StorageClass)',
      keyComponents: ['PersistentVolume', 'PersistentVolumeClaim', 'StorageClass', 'CSI Driver'],
      bestPractices: ['StorageClass 一律開啟 volumeBindingMode: WaitForFirstConsumer 避開跨可用區掛載錯誤', '關鍵資料庫啟用 reclaimPolicy: Retain'],
      docsLinks: [{ title: 'Persistent Volumes', url: 'https://kubernetes.io/docs/concepts/storage/persistent-volumes/' }],
    },
  },
  {
    id: 'configmap-secret',
    name: 'ConfigMap & Secret 組態管理',
    fullName: 'Decoupling Configuration from Container Images',
    subtitle: '環境變數注入、Volume 掛載熱更新與 Secret 靜態加密提醒',
    category: 'storage-security',
    badge: 'core/v1',
    nodes: [
      { id: 'api', label: 'ConfigMap / Secret', kind: 'apiserver', x: -2.3, y: 0.3 },
      { id: 'node', label: 'kubelet', kind: 'node', x: 0.0, y: 0.1 },
      { id: 'pod', label: 'App Pod', sublabel: 'env + /etc/config', kind: 'pod', x: 2.3, y: -0.3 },
    ],
    links: [
      { from: 'api', to: 'node', style: 'solid' },
      { from: 'node', to: 'pod', style: 'solid' },
    ],
    steps: [
      {
        id: 'cm-1',
        title: '1. 區分 ConfigMap（非機密設定）與 Secret（敏感憑證）',
        description:
          '將設定檔與映像檔分離，實現同一份映像跑遍 Dev/Staging/Prod。注意 Secret 的 YAML 只是 Base64「編碼」而非加密！必須在 apiserver 開啟 etcd EncryptionConfiguration 或搭配 External Secrets Operator 才真正安全。',
        keyPoints: [
          { label: 'Base64 迷思', value: 'Base64 人人都能秒解，絕不能將明文 Secret YAML 推上 Git！' },
        ],
        messages: [
          {
            id: 'cm-m1',
            name: 'Inject envFrom + Mount Volume',
            timestamp: '0.000s',
            fromNode: 'api',
            toNode: 'pod',
            path: ['api', 'node', 'pod'],
            color: 'security',
            summary: 'kubelet 以 tmpfs 記憶體檔案系統掛載 Secret，不落地寫入磁碟',
            apiEndpoint: 'core/v1 ConfigMap & Secret',
            kubectlCmd: 'kubectl create secret generic db-cred --from-literal=pass=s3cr3t',
            ...mYaml('Secret & ConfigMap Usage', ['envFrom:', '  - configMapRef:', '      name: app-config', 'volumeMounts:', '  - name: tls-secret', '    mountPath: /etc/tls', '    readOnly: true'], 'Secret 掛載採用 tmpfs RAM 空間，Pod 刪除立即消散'),
          },
        ],
      },
      {
        id: 'cm-2',
        title: '2. 檔案掛載支援熱更新，環境變數不支援',
        description:
          '更新 ConfigMap 後，以 Volume 掛載的檔案會在約 1 分鐘內由 kubelet 自動更新符號連結；但透過 env / envFrom 注入的環境變數只有在 Pod 重建後才會生效！',
        keyPoints: [{ label: '實務技巧', value: '使用 Reloader 或 Helm checksum annotation 在設定變更時自動滾動重啟 Pod' }],
        messages: [
          {
            id: 'cm-m2',
            name: 'kubelet Sync Volume Mount',
            timestamp: '0.030s',
            fromNode: 'node',
            toNode: 'pod',
            path: ['node', 'pod'],
            color: 'watch',
            summary: '掛載檔案自動更新（subPath 掛載除外！）',
            apiEndpoint: 'kubelet AtomicWriter Sync',
            kubectlCmd: 'kubectl rollout restart deploy/web',
            ...mYaml('ConfigMap Hot-Reload Caveat', ['# envFrom: 不會自動更新，需重啟 Pod', '# volumeMount: 會自動更新', '# volumeMount + subPath: 不會自動更新！'], '使用 subPath 掛載單一檔案會喪失自動熱更新能力'),
          },
        ],
      },
    ],
    overview: {
      summary:
        'ConfigMap 與 Secret 讓應用遵循 Twelve-Factor App 原則，把組態與映像檔徹底解耦。搭配 KMS / External Secrets Operator（對接 Vault / AWS Secrets Manager）能補齊企業級密鑰管理安全。',
      layer: 'Config & Security 組態',
      apiGroup: 'core/v1 (ConfigMap / Secret)',
      keyComponents: ['ConfigMap', 'Secret (tmpfs)', 'immutable: true', 'External Secrets'],
      bestPractices: ['對不再變動的大型組態設定 immutable: true 可減輕 apiserver Watch 壓力並防止誤改'],
      docsLinks: [{ title: 'Secrets', url: 'https://kubernetes.io/docs/concepts/configuration/secret/' }],
    },
  },
  {
    id: 'rbac-sa',
    name: 'RBAC 與 ServiceAccount',
    fullName: 'Role-Based Access Control & Workload Identity',
    subtitle: 'Role / ClusterRole、Binding 與最小權限原則',
    category: 'storage-security',
    badge: 'rbac.authorization.k8s.io',
    nodes: [
      { id: 'pod', label: 'Pod (ServiceAccount)', sublabel: 'sa: ci-deployer', kind: 'pod', x: -2.4, y: 0.4 },
      { id: 'api', label: 'kube-apiserver (RBAC)', kind: 'apiserver', x: 0.0, y: 0.1 },
      { id: 'ctrl', label: 'Role + RoleBinding', sublabel: 'verbs: get,list,patch', kind: 'controller', x: 2.4, y: -0.3 },
    ],
    links: [
      { from: 'pod', to: 'api', style: 'solid' },
      { from: 'api', to: 'ctrl', style: 'dashed' },
    ],
    steps: [
      {
        id: 'rbac-1',
        title: '1. Pod 透過 ServiceAccount 投影短期 JWT Token 認證',
        description:
          'Pod 預設掛載 /var/run/secrets/kubernetes.io/serviceaccount/token（現代版為 TokenRequest API 簽發之有期限、綁定 Pod 生命週期的 JWT）。若 Pod 不需要呼叫 K8s API，建議設 automountServiceAccountToken: false 縮小攻擊面。',
        keyPoints: [{ label: '安全最佳實踐', value: '不用 default SA；不需存取 K8s API 則關閉自動掛載' }],
        messages: [
          {
            id: 'rbac-m1',
            name: 'API Call with Projected SA Token',
            timestamp: '0.000s',
            fromNode: 'pod',
            toNode: 'api',
            path: ['pod', 'api'],
            color: 'security',
            summary: 'Pod 攜帶短期綁定 JWT Token 向 apiserver 發起請求',
            apiEndpoint: 'Authorization: Bearer <BoundServiceAccountToken>',
            kubectlCmd: 'kubectl auth can-i list pods --as=system:serviceaccount:prod:ci-deployer -n prod',
            ...mYaml('ServiceAccount Hardening', ['kind: ServiceAccount', 'metadata:', '  name: app-sa', 'automountServiceAccountToken: false'], '不需呼叫 API 的普通業務 Pod 應關閉 Token 掛載'),
          },
        ],
      },
      {
        id: 'rbac-2',
        title: '2. Role (單一 Namespace) vs ClusterRole (全叢集)',
        description:
          'RBAC 是純白名單機制（只有允許、沒有明確拒絕）：Role 定義「對哪些資源（pods/deployments）能做哪些動作（get/list/watch/patch）」，再透過 RoleBinding 把該 Role 綁定給特定 ServiceAccount 或使用者群組。',
        keyPoints: [
          { label: '四象限組合', value: 'Role + RoleBinding (限單 NS)；ClusterRole + ClusterRoleBinding (全叢集)' },
          { label: '複用技巧', value: 'RoleBinding 也可以引用 ClusterRole，將通用權限限縮在單一 Namespace 內！' },
        ],
        messages: [
          {
            id: 'rbac-m2',
            name: 'RBAC Allow (Role + RoleBinding)',
            timestamp: '0.012s',
            fromNode: 'api',
            toNode: 'ctrl',
            path: ['api', 'ctrl'],
            color: 'api',
            summary: '比對規則通過，放行對 prod 命名空間 Deployment 的滾動更新權限',
            apiEndpoint: 'rbac.authorization.k8s.io/v1',
            kubectlCmd: 'kubectl get role,rolebinding -n prod',
            ...mYaml('RBAC Least Privilege', ['kind: Role', 'rules:', '  - apiGroups: ["apps"]', '    resources: ["deployments"]', '    verbs: ["get", "list", "patch"]', '---', 'kind: RoleBinding', 'subjects:', '  - kind: ServiceAccount', '    name: ci-deployer', 'roleRef:', '  kind: Role', '  name: deploy-updater'], '嚴格遵守最小權限原則，避免濫用 cluster-admin'),
          },
        ],
      },
    ],
    overview: {
      summary:
        'RBAC（基於角色的存取控制）與 ServiceAccount 共同構成 Kubernetes 的身份授權體系。妥善區分 Namespace 範圍的 Role 與全叢集 ClusterRole，並使用 kubectl auth can-i 驗證權限，是防禦縱深的核心。',
      layer: 'Security 授權與身份認證',
      apiGroup: 'rbac.authorization.k8s.io/v1',
      keyComponents: ['ServiceAccount', 'Role / ClusterRole', 'RoleBinding / ClusterRoleBinding'],
      bestPractices: ['絕不把 cluster-admin 綁定給 CI/CD 機器人或應用 Pod', '善用 kubectl auth can-i --as=... 進行權限測試'],
      docsLinks: [{ title: 'Using RBAC Authorization', url: 'https://kubernetes.io/docs/reference/access-authn-authz/rbac/' }],
    },
  },
  {
    id: 'probes-qos',
    name: '健康探針與 QoS 等級',
    fullName: 'Startup / Liveness / Readiness Probes & Pod QoS Classes',
    subtitle: '別再用 Liveness 檢查外部 DB！與 OOMKilled 優先驅逐順序',
    category: 'storage-security',
    badge: 'Reliability',
    nodes: [
      { id: 'node', label: 'kubelet', kind: 'node', x: -2.4, y: 0.3 },
      { id: 'pod', label: 'App Pod', sublabel: 'Startup/Liveness/Ready', kind: 'pod', x: 0.0, y: 0.1 },
      { id: 'svc', label: 'Service Endpoints', kind: 'service', x: 2.4, y: -0.3 },
    ],
    links: [
      { from: 'node', to: 'pod', style: 'solid' },
      { from: 'pod', to: 'svc', style: 'dashed' },
    ],
    steps: [
      {
        id: 'prb-1',
        title: '1. 三大探針黃金分工：Startup / Readiness / Liveness',
        description:
          '① StartupProbe 保護啟動慢的 Java/AI 應用不被提早殺掉；② ReadinessProbe 失敗時「只把 Pod 移出 Service Endpoints 暫停收流量，不重啟容器」；③ LivenessProbe 失敗時會直接殺掉並重啟容器（切忌在 Liveness 檢查外部資料庫，否則 DB 閃斷會導致全體 Pod 雪崩重啟！）。',
        keyPoints: [
          { label: 'Readiness 失敗', value: '移出 Endpoints（止血等待恢復）' },
          { label: 'Liveness 失敗', value: '重啟容器（拯救死鎖進程）' },
        ],
        messages: [
          {
            id: 'prb-m1',
            name: 'Readiness Fail → Remove from Service',
            timestamp: '0.000s',
            fromNode: 'node',
            toNode: 'svc',
            path: ['node', 'pod', 'svc'],
            color: 'alert',
            summary: 'Readiness /readyz 回傳 503，立刻將該 Pod 摘除流量',
            apiEndpoint: 'EndpointSlice Ready=false',
            kubectlCmd: 'kubectl describe pod web-app',
            ...mYaml('Three Probes Best Practice', ['startupProbe:', '  httpGet: { path: /healthz, port: 8080 }', '  failureThreshold: 30', '  periodSeconds: 5', 'readinessProbe:', '  httpGet: { path: /readyz, port: 8080 }', 'livenessProbe:', '  httpGet: { path: /livez, port: 8080 }'], 'Startup 通過後才正式開啟 Liveness 與 Readiness 檢查'),
          },
        ],
      },
      {
        id: 'prb-2',
        title: '2. QoS 三大等級：Guaranteed / Burstable / BestEffort',
        description:
          '當節點記憶體耗盡發生 OOM 壓力時，Linux 核心與 kubelet 會依序先殺掉 BestEffort（沒設 requests/limits）→ 再殺超額使用最多的 Burstable → 最後才動 Guaranteed（全部容器 requests == limits）。',
        keyPoints: [{ label: 'Guaranteed 條件', value: '每個容器都設了 CPU & Memory 且 requests === limits' }],
        messages: [
          {
            id: 'prb-m2',
            name: 'QoS Protection (Guaranteed)',
            timestamp: '0.025s',
            fromNode: 'node',
            toNode: 'pod',
            path: ['node', 'pod'],
            color: 'schedule',
            summary: '核心服務設定 Guaranteed 獲得最高存活優先權',
            apiEndpoint: 'status.qosClass: Guaranteed',
            kubectlCmd: 'kubectl get pod app -o jsonpath="{.status.qosClass}"',
            ...mYaml('Guaranteed QoS', ['resources:', '  requests:', '    cpu: "500m"', '    memory: "512Mi"', '  limits:', '    cpu: "500m"', '    memory: "512Mi"'], '注意：若為避免 CFS Throttling 而不設 CPU limits，Pod 會變成 Burstable 而非 Guaranteed'),
          },
        ],
      },
    ],
    overview: {
      summary:
        '正確配置 Startup / Readiness / Liveness 三種探針是確保高可用服務不掉包、不雪崩的基石；而理解 Pod QoS 等級與 cgroups 限制則能保護核心業務免於節點記憶體吃緊時被優先 OOMKill。',
      layer: 'Reliability 穩定性設計',
      apiGroup: 'core/v1 (PodSpec.containers)',
      keyComponents: ['startupProbe', 'readinessProbe', 'livenessProbe', 'QoS Class'],
      bestPractices: ['絕對不要在 livenessProbe 檢查外部資料庫或依賴服務', '核心有狀態資料庫與系統元件應設定 Guaranteed QoS'],
      docsLinks: [{ title: 'Configure Liveness, Readiness and Startup Probes', url: 'https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/' }],
    },
  },
  {
    id: 'taints-affinity',
    name: 'Taints、Tolerations 與 Affinity',
    fullName: 'Node Taints, Tolerations, NodeAffinity & PodAntiAffinity',
    subtitle: '節點排斥、容忍、GPU 專用節點與跨區高可用分散',
    category: 'storage-security',
    badge: 'Scheduling',
    nodes: [
      { id: 'sched', label: 'kube-scheduler', kind: 'scheduler', x: -2.4, y: 0.2 },
      { id: 'n1', label: '一般節點 (Zone A)', kind: 'node', x: 0.4, y: -0.9 },
      { id: 'n2', label: 'GPU 節點 (Tainted)', sublabel: 'gpu=true:NoSchedule', kind: 'node', x: 0.4, y: 0.9 },
      { id: 'pod', label: 'AI 訓練 Pod', sublabel: 'Toleration + Affinity', kind: 'pod', x: 2.5, y: 0.9 },
    ],
    links: [
      { from: 'sched', to: 'n1', style: 'dashed' },
      { from: 'sched', to: 'n2', style: 'solid' },
      { from: 'n2', to: 'pod', style: 'solid' },
    ],
    steps: [
      {
        id: 'ta-1',
        title: '1. Taint 設於節點（排斥普通 Pod），Toleration 設於 Pod（允許進入）',
        description:
          '若想把昂貴的 GPU 節點留給 AI 任務，先在節點加上 Taint（gpu=true:NoSchedule），一般無辜的網頁 Pod 就不會被排進來。AI Pod 則加上對應 Toleration 取得入場券。',
        keyPoints: [
          { label: '三大 Effect', value: 'NoSchedule / PreferNoSchedule / NoExecute (驅逐已運行 Pod)' },
          { label: '易錯觀念', value: 'Toleration 只代表「不排斥」，不保證一定只去 GPU 節點，須搭配 NodeAffinity！' },
        ],
        messages: [
          {
            id: 'ta-m1',
            name: 'Match Taint + NodeAffinity → GPU Node',
            timestamp: '0.000s',
            fromNode: 'sched',
            toNode: 'pod',
            path: ['sched', 'n2', 'pod'],
            color: 'schedule',
            summary: '結合 Toleration（准入）與 NodeAffinity（吸引）精準落於 GPU 節點',
            apiEndpoint: 'Scheduler TaintToleration + NodeAffinity',
            kubectlCmd: 'kubectl taint nodes gpu-node-1 gpu=true:NoSchedule',
            ...mYaml('Toleration + NodeAffinity', ['tolerations:', '  - key: "gpu"', '    operator: "Equal"', '    value: "true"', '    effect: "NoSchedule"', 'affinity:', '  nodeAffinity:', '    requiredDuringSchedulingIgnoredDuringExecution:', '      nodeSelectorTerms:', '        - matchExpressions:', '            - key: accelerator', '              operator: In', '              values: ["nvidia-l4"]'], 'Taint 負責把別人擋在門外，NodeAffinity 負責把自己吸進去'),
          },
        ],
      },
      {
        id: 'ta-2',
        title: '2. PodAntiAffinity 與 TopologySpreadConstraints 分散風險',
        description:
          '透過 podAntiAffinity 或 topologySpreadConstraints，規定同一個服務的多個副本不得集中落在同一台 Node 或同一個雲端可用區（Zone），防止單機故障造成服務全滅。',
        keyPoints: [{ label: '高可用', value: 'topologyKey: topology.kubernetes.io/zone' }],
        messages: [
          {
            id: 'ta-m2',
            name: 'Spread Replicas Across Zones',
            timestamp: '0.025s',
            fromNode: 'sched',
            toNode: 'n1',
            path: ['sched', 'n1'],
            color: 'watch',
            summary: '確保多個副本均勻打散至不同可用區與主機',
            apiEndpoint: 'PodTopologySpread Plugin',
            kubectlCmd: 'kubectl get pods -o wide',
            ...mYaml('TopologySpreadConstraints', ['topologySpreadConstraints:', '  - maxSkew: 1', '    topologyKey: topology.kubernetes.io/zone', '    whenUnsatisfiable: DoNotSchedule', '    labelSelector:', '      matchLabels:', '        app: web'], '保證各可用區之間的副本數差距最多不超過 1'),
          },
        ],
      },
    ],
    overview: {
      summary:
        'K8s 提供豐富的進階排程控制原語：Taints & Tolerations 讓節點保有拒絕權（常見於 Control Plane、GPU 專區與驅逐維護），NodeAffinity / PodAntiAffinity 與 TopologySpreadConstraints 則精準實現親和吸引與跨區高可用容錯。',
      layer: 'Scheduling 進階放置策略',
      apiGroup: 'core/v1 (PodSpec)',
      keyComponents: ['Taints / Tolerations', 'NodeAffinity', 'PodAntiAffinity', 'TopologySpreadConstraints'],
      bestPractices: ['專用節點池（如 GPU/DB）務必同時設定 Taint（防一般 Pod 誤入）與 NodeAffinity（拉目標 Pod 進來）'],
      docsLinks: [{ title: 'Taints and Tolerations', url: 'https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/' }],
    },
  },
  {
    id: 'troubleshooting',
    name: '叢集故障排錯流程',
    fullName: 'Systematic Kubernetes Debugging & Diagnostics',
    subtitle: 'Pending、ImagePullBackOff、CrashLoopBackOff 與 Service 502 排查 SOP',
    category: 'storage-security',
    badge: 'Debugging',
    nodes: [
      { id: 'kubectl', label: '維運工程師', kind: 'kubectl', x: -2.5, y: 0.3 },
      { id: 'api', label: 'Events / Describe', kind: 'apiserver', x: -0.3, y: -0.7 },
      { id: 'pod', label: '故障 Pod', sublabel: 'CrashLoop / Pending', kind: 'pod', x: 0.0, y: 0.8 },
      { id: 'svc', label: 'Service / Endpoints', kind: 'service', x: 2.4, y: 0.0 },
    ],
    links: [
      { from: 'kubectl', to: 'api', style: 'solid' },
      { from: 'kubectl', to: 'pod', style: 'dashed' },
      { from: 'pod', to: 'svc', style: 'dashed' },
    ],
    steps: [
      {
        id: 'dbg-1',
        title: '1. 第一步永遠看 Events：kubectl describe pod / get events',
        description:
          '遇到 Pending 或 ImagePullBackOff 時看 logs 是沒用的（容器根本還沒啟動）。立刻執行 kubectl describe pod <name>，最底下的 Events 會直接告訴你確切原因（如節點資源不足、PVC 未綁定或 Registry 401 權限錯誤）。',
        keyPoints: [
          { label: 'Pending 排錯', value: 'kubectl describe pod → 查 FailedScheduling Events' },
          { label: 'ImagePullBackOff', value: '檢查 image 名稱拼寫與 imagePullSecrets' },
        ],
        messages: [
          {
            id: 'dbg-m1',
            name: 'kubectl describe pod (Check Events)',
            timestamp: '0.000s',
            fromNode: 'kubectl',
            toNode: 'api',
            path: ['kubectl', 'api'],
            color: 'api',
            summary: '讀取控制平面與 kubelet 寫入的 Warning Events',
            apiEndpoint: 'GET /api/v1/namespaces/prod/events',
            kubectlCmd: 'kubectl describe pod broken-pod -n prod',
            ...mYaml('Diagnostic Events', ['Warning  FailedScheduling  0/3 nodes are available: 3 Insufficient memory.', 'Warning  Failed            Error: ErrImagePull (401 Unauthorized)'], '90% 的排程與映像拉取問題在 describe Events 一目瞭然'),
          },
        ],
      },
      {
        id: 'dbg-2',
        title: '2. CrashLoopBackOff 看 --previous 日誌與 Exit Code',
        description:
          '容器剛啟動就閃退時，直接 kubectl logs 往往看到空輸出或剛重啟的畫面，加上 --previous (-p) 才能看上一次崩潰前的最後遺言！若 Last State Reason 是 OOMKilled (Exit Code 137)，代表記憶體超過 limits 需調高記憶體或修漏。',
        keyPoints: [
          { label: 'Exit Code 137', value: 'SIGKILL / OOMKilled（記憶體超標）' },
          { label: 'Exit Code 1 / 127', value: '應用程式啟動異常 / 找不到執行指令' },
        ],
        messages: [
          {
            id: 'dbg-m2',
            name: 'kubectl logs --previous (Exit 137)',
            timestamp: '0.020s',
            fromNode: 'kubectl',
            toNode: 'pod',
            path: ['kubectl', 'pod'],
            color: 'alert',
            summary: '查看上一次崩潰前的容器 stdout/stderr 與終止原因',
            apiEndpoint: 'GET /api/v1/namespaces/prod/pods/app/log?previous=true',
            kubectlCmd: 'kubectl logs app-pod --previous -c app',
            ...mYaml('Previous Termination State', ['lastState:', '  terminated:', '    exitCode: 137', '    reason: OOMKilled'], 'Distroless 無 Shell 容器可用 kubectl debug -it 掛載 ephemeral container 除錯'),
          },
        ],
      },
      {
        id: 'dbg-3',
        title: '3. Service 不通 / 502 Bad Gateway：對照 Endpoints 與 targetPort',
        description:
          'Pod 明明是 Running，連線 Service 卻 Timeout 或 502？立刻檢查 kubectl get endpointslices -l kubernetes.io/service-name=<svc>：如果清單是空的 (<none>)，代表 Service selector 標籤拼錯，或 Pod 的 readinessProbe 沒通過；若清單有 IP 但還是連不上，檢查 targetPort 與容器內程式是否只監聽 127.0.0.1（應綁定 0.0.0.0）。',
        keyPoints: [{ label: '黃金指令', value: 'kubectl get endpointslices -l kubernetes.io/service-name=<svc> + kubectl port-forward' }],
        messages: [
          {
            id: 'dbg-m3',
            name: 'Verify Endpoints & Label Selector',
            timestamp: '0.040s',
            fromNode: 'pod',
            toNode: 'svc',
            path: ['pod', 'svc'],
            color: 'traffic',
            summary: '確認 Service selector、targetPort 與 Pod Readiness 完全匹配',
            apiEndpoint: 'GET /api/v1/namespaces/prod/endpoints/api-svc',
            kubectlCmd: 'kubectl get endpointslices -n prod -l kubernetes.io/service-name=api-svc && kubectl get pods --show-labels',
            ...mYaml('Endpoint Checklist', ['1. EndpointSlice 的 endpoints 是否為空？', '2. Service selector 與 Pod labels 是否完全一致？', '3. Pod ReadinessProbe 是否為 True？', '4. 容器程式是否監聽 0.0.0.0:<targetPort> 而非 localhost？'], '逐步縮圈 3 分鐘內定位所有 K8s 網路斷點'),
          },
        ],
      },
    ],
    overview: {
      summary:
        '系統化的 Kubernetes 除錯 SOP 能大幅縮短線上故障修復時間（MTTR）：從「狀態分流（Pending 看 describe / Crash 看 logs -p / 連不通看 Endpoints）」出發，配合 kubectl debug 臨時除錯容器快速定位根本原因。',
      layer: 'Operations 系統化除錯',
      apiGroup: 'kubectl diagnostics / EphemeralContainers',
      keyComponents: ['kubectl describe', 'kubectl logs --previous', 'kubectl get endpointslices', 'kubectl debug'],
      bestPractices: ['對無 Shell 的精簡生產映像檔，使用 kubectl debug -it <pod> --image=nicolaka/netshoot 現場抓封包與除錯'],
      docsLinks: [{ title: 'Troubleshooting Clusters', url: 'https://kubernetes.io/docs/tasks/debug/' }],
    },
  },
];
