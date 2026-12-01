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

export const WORKLOAD_TOPICS: K8sTopicDef[] = [
  {
    id: 'pod-lifecycle',
    name: 'Pod 生命週期',
    fullName: 'Pod Phases, InitContainers, Sidecars & Graceful Termination',
    subtitle: 'Pending → Init → Running → PreStop/SIGTERM 優雅終止',
    category: 'workloads',
    badge: 'core/v1',
    nodes: [
      { id: 'api', label: 'kube-apiserver', kind: 'apiserver', x: -2.4, y: 0.3 },
      { id: 'node', label: 'kubelet', kind: 'node', x: -0.2, y: 0.1 },
      { id: 'pod', label: 'Pod (Init + App + Sidecar)', kind: 'pod', x: 2.3, y: -0.3 },
    ],
    links: [
      { from: 'api', to: 'node', style: 'solid' },
      { from: 'node', to: 'pod', style: 'solid' },
    ],
    steps: [
      {
        id: 'pod-1',
        title: '1. Pending 與 InitContainers 順序啟動',
        description:
          'Pod 排程到節點後，會先依序執行完所有 initContainers（例如等待資料庫就緒或下載設定檔）；一般 init container 必須 exit 0 才會執行下一個；Native Sidecar（restartPolicy: Always 的 initContainer）則在 init 階段就啟動並持續運行，不需等待結束。全部一般 init container 成功後，主容器才會開始啟動。',
        keyPoints: [
          { label: 'Init 特性', value: '循序執行、必須全部成功才進下一階段' },
          { label: 'Pod 共享', value: '同 Pod 內容器共享 localhost 與 Volume' },
        ],
        messages: [
          {
            id: 'pod-m1',
            name: 'InitContainer: wait-for-db (exit 0)',
            timestamp: '0.000s',
            fromNode: 'node',
            toNode: 'pod',
            path: ['node', 'pod'],
            color: 'schedule',
            summary: '依序執行前置初始化容器',
            apiEndpoint: 'CRI StartContainer (initContainers)',
            kubectlCmd: 'kubectl logs my-pod -c wait-for-db',
            ...mYaml('InitContainer Spec', ['initContainers:', '  - name: wait-for-db', '    image: busybox:1.36', '    command: ["sh", "-c", "until nc -z db 5432; do sleep 2; done"]'], '前置檢查通過才啟動主應用程式'),
          },
        ],
      },
      {
        id: 'pod-2',
        title: '2. Running 階段與 CrashLoopBackOff 指數退避',
        description:
          '主容器啟動後若持續以非 0 狀態碼崩潰，kubelet 不會無限高速重啟，而是採指數退避等待（10s → 20s → 40s → 上限 5 分鐘），狀態顯示 CrashLoopBackOff。',
        keyPoints: [{ label: '常見原因', value: '程式 Bug、環境變數缺漏、Command 錯誤或 OOMKilled (137)' }],
        messages: [
          {
            id: 'pod-m2',
            name: 'Container Running / Status Sync',
            timestamp: '0.040s',
            fromNode: 'pod',
            toNode: 'api',
            path: ['pod', 'node', 'api'],
            color: 'traffic',
            summary: '主容器進入 Running 且 Ready=True',
            apiEndpoint: 'PATCH /api/v1/namespaces/prod/pods/app/status',
            kubectlCmd: 'kubectl get pod app -w',
            ...mYaml('Pod Status', ['status:', '  phase: Running', '  containerStatuses:', '    - name: app', '      ready: true', '      restartCount: 0'], '正常運作中'),
          },
        ],
      },
      {
        id: 'pod-3',
        title: '3. 優雅終止（Graceful Termination）：PreStop + SIGTERM',
        description:
          '刪除 Pod 時，兩條路徑同時發生：① EndpointSlice 立刻移除該 Pod IP 停止收新流量；② kubelet 先執行 preStop Hook（如 sleep 5 等待 iptables 更新完畢），再送出 SIGTERM，若超過 terminationGracePeriodSeconds（預設 30s）仍未退出才發 SIGKILL。',
        keyPoints: [
          { label: '零停機關鍵', value: '搭配 preStop sleep 避免流量摘除與 SIGTERM 競爭條件' },
        ],
        messages: [
          {
            id: 'pod-m3',
            name: 'preStop → SIGTERM → Grace Period',
            timestamp: '10.000s',
            fromNode: 'node',
            toNode: 'pod',
            path: ['node', 'pod'],
            color: 'alert',
            summary: '先執行 preStop Hook 再送 SIGTERM 優雅收尾進行中連線',
            apiEndpoint: 'DELETE /api/v1/namespaces/prod/pods/app',
            kubectlCmd: 'kubectl delete pod app --grace-period=30',
            ...mYaml('Lifecycle Hook', ['lifecycle:', '  preStop:', '    exec:', '      command: ["/bin/sh", "-c", "sleep 5"]', 'terminationGracePeriodSeconds: 30'], '確保現有請求處理完畢不回傳 502'),
          },
        ],
      },
    ],
    overview: {
      summary:
        'Pod 是 Kubernetes 最小的可排程單位，封裝了一個或多個共享網路命名空間與儲存卷的容器。理解 InitContainer、重啟策略、CrashLoopBackOff 及優雅終止時序，是打造零停機微服務的必修課。',
      layer: 'Workloads 基礎單元',
      apiGroup: 'core/v1 (Pod)',
      keyComponents: ['Pause Container', 'InitContainers', 'Sidecar Containers', 'PreStop Hook'],
      bestPractices: ['實作 SIGTERM 訊號處理並搭配 preStop sleep 5s 達成零中斷更新', '生產環境勿直接建立裸 Pod，應交由 Deployment/StatefulSet 管理'],
      docsLinks: [{ title: 'Pod Lifecycle', url: 'https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/' }],
    },
  },
  {
    id: 'deployment-rollout',
    name: 'Deployment 滾動更新',
    fullName: 'Deployment, ReplicaSet & RollingUpdate Strategy',
    subtitle: 'maxSurge / maxUnavailable 零停機升級與 Revision 回滾',
    category: 'workloads',
    badge: 'apps/v1',
    nodes: [
      { id: 'kubectl', label: 'kubectl', kind: 'kubectl', x: -2.5, y: 0.3 },
      { id: 'ctrl', label: 'Deployment Ctrl', kind: 'controller', x: -0.4, y: 0.1 },
      { id: 'rs1', label: 'ReplicaSet v1', sublabel: '舊版 (縮容中)', kind: 'pod', x: 2.2, y: -0.8 },
      { id: 'rs2', label: 'ReplicaSet v2', sublabel: '新版 (擴容中)', kind: 'pod', x: 2.2, y: 0.8 },
    ],
    links: [
      { from: 'kubectl', to: 'ctrl', style: 'solid' },
      { from: 'ctrl', to: 'rs1', style: 'dashed' },
      { from: 'ctrl', to: 'rs2', style: 'solid' },
    ],
    steps: [
      {
        id: 'dep-1',
        title: '1. 更新 image: v2 觸發產生新 ReplicaSet',
        description:
          '當修改 Deployment.spec.template（例如映像版本 v1 → v2），Deployment Controller 不會直接改舊 Pod，而是建立一個全新的 ReplicaSet v2，準備進行漸進式替換。',
        keyPoints: [
          { label: 'maxSurge', value: '25%（允許暫時多開的新 Pod 數）' },
          { label: 'maxUnavailable', value: '25%（更新期間允許不可用的最大比例）' },
        ],
        messages: [
          {
            id: 'dep-m1',
            name: 'kubectl set image v1 → v2',
            timestamp: '0.000s',
            fromNode: 'kubectl',
            toNode: 'ctrl',
            path: ['kubectl', 'ctrl'],
            color: 'api',
            summary: '修改 Pod Template 產生 Revision 2',
            apiEndpoint: 'PATCH /apis/apps/v1/namespaces/prod/deployments/web',
            kubectlCmd: 'kubectl set image deploy/web app=my-app:v2 && kubectl annotate deploy/web kubernetes.io/change-cause="Upgrade to v2"',
            ...mYaml('RollingUpdate Strategy', ['strategy:', '  type: RollingUpdate', '  rollingUpdate:', '    maxSurge: 1', '    maxUnavailable: 0'], 'maxUnavailable: 0 保證任何時刻皆維持足額健康副本'),
          },
        ],
      },
      {
        id: 'dep-2',
        title: '2. 新 Pod 通過 ReadinessProbe 後才縮減舊 Pod',
        description:
          'ReplicaSet v2 先擴容 +1，必須等到新 Pod 的 readinessProbe 通過、開始接收 Service 流量後，Deployment Controller 才通知 ReplicaSet v1 縮容 -1，重複交替直到全部替換完成。',
        keyPoints: [{ label: '安全閥', value: '若新版 Pod 卡在 CrashLoop，滾動更新自動停住保護舊版流量' }],
        messages: [
          {
            id: 'dep-m2',
            name: 'Scale Up RS-v2 (+1 Ready) → Scale Down RS-v1 (-1)',
            timestamp: '0.045s',
            fromNode: 'ctrl',
            toNode: 'rs2',
            path: ['ctrl', 'rs2'],
            color: 'watch',
            summary: '確認新版就緒才逐步淘汰舊版副本',
            apiEndpoint: 'PUT /apis/apps/v1/namespaces/prod/replicasets/web-v2',
            kubectlCmd: 'kubectl rollout status deploy/web',
            ...mYaml('Rollout Progress', ['revision: 2', 'updatedReplicas: 2', 'readyReplicas: 3', 'unavailableReplicas: 0'], '滾動交替進行中'),
          },
        ],
      },
      {
        id: 'dep-3',
        title: '3. 保留舊 RS 實現秒級 Undo 回滾',
        description:
          '更新結束後舊 ReplicaSet v1 會以 replicas=0 保留下來（預設保留 revisionHistoryLimit: 10 筆）。發現 v2 有嚴重 Bug 時，執行 rollout undo 即可瞬間擴回 v1。',
        keyPoints: [{ label: '一鍵回滾', value: 'kubectl rollout undo deploy/web' }],
        messages: [
          {
            id: 'dep-m3',
            name: 'Rollout Undo → Restore RS-v1',
            timestamp: '1.200s',
            fromNode: 'kubectl',
            toNode: 'rs1',
            path: ['kubectl', 'ctrl', 'rs1'],
            color: 'alert',
            summary: '發現異常立即回退至前一個穩定 ReplicaSet Revision',
            apiEndpoint: 'Deployment Rollback to Revision 1',
            kubectlCmd: 'kubectl rollout undo deploy/web --to-revision=1',
            ...mYaml('Rollout History', ['REVISION  CHANGE-CAUSE', '1         Initial v1 deploy', '2         Upgrade to v2 (Rolled back)'], '不需重新 CI/CD 建置即可迅速止血'),
          },
        ],
      },
    ],
    overview: {
      summary:
        'Deployment 是管理無狀態應用最核心的工作負載資源。透過控制底層多個版本的 ReplicaSet，實現可控步進（maxSurge / maxUnavailable）的零停機滾動升級、暫停（Pause）與秒級版本回滾。',
      layer: 'Workloads 無狀態管理',
      apiGroup: 'apps/v1 (Deployment / ReplicaSet)',
      keyComponents: ['Deployment', 'ReplicaSet', 'RollingUpdate', 'RevisionHistory'],
      bestPractices: ['高可用服務建議設 maxUnavailable: 0 且務必設定 readinessProbe', '搭配 minReadySeconds 與 progressDeadlineSeconds 偵測卡死更新'],
      docsLinks: [{ title: 'Deployments', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/' }],
    },
  },
  {
    id: 'statefulset',
    name: 'StatefulSet 有狀態服務',
    fullName: 'StatefulSet, Stable Network IDs & VolumeClaimTemplates',
    subtitle: '固定順序命名 (db-0, db-1)、專屬 PVC 與 Headless DNS',
    category: 'workloads',
    badge: 'apps/v1',
    nodes: [
      { id: 'ctrl', label: 'StatefulSet Ctrl', kind: 'controller', x: -2.4, y: 0.3 },
      { id: 'svc', label: 'Headless Service', sublabel: 'clusterIP: None', kind: 'service', x: -0.2, y: -0.8 },
      { id: 'pod0', label: 'postgres-0 (Primary)', kind: 'pod', x: 1.4, y: -0.3 },
      { id: 'pvc0', label: 'PVC data-postgres-0', kind: 'storage', x: 2.7, y: 0.6 },
    ],
    links: [
      { from: 'ctrl', to: 'pod0', style: 'solid' },
      { from: 'svc', to: 'pod0', style: 'dashed' },
      { from: 'pod0', to: 'pvc0', style: 'solid' },
    ],
    steps: [
      {
        id: 'sts-1',
        title: '1. 嚴格有序啟動與固定 Pod 名稱',
        description:
          'StatefulSet 為每個副本分配固定序號名稱（postgres-0、postgres-1）。預設 OrderedReady 模式下，必須等 postgres-0 變成 Ready 後，才會建立 postgres-1。',
        keyPoints: [
          { label: '命名規則', value: '<statefulset>-0, -1, -2（不會出現隨機雜湊後綴）' },
          { label: '縮容順序', value: '逆序刪除（先刪 postgres-2 再刪 postgres-1）' },
        ],
        messages: [
          {
            id: 'sts-m1',
            name: 'Create Ordered Pod postgres-0',
            timestamp: '0.000s',
            fromNode: 'ctrl',
            toNode: 'pod0',
            path: ['ctrl', 'pod0'],
            color: 'schedule',
            summary: '依序建立第 0 號主節點並等待 Ready',
            apiEndpoint: 'POST /apis/apps/v1/namespaces/db/statefulsets',
            kubectlCmd: 'kubectl get sts,pods -n db',
            ...mYaml('StatefulSet Spec', ['kind: StatefulSet', 'spec:', '  serviceName: "postgres-headless"', '  replicas: 3', '  podManagementPolicy: OrderedReady'], '確保主從複寫拓撲有穩定啟動順序'),
          },
        ],
      },
      {
        id: 'sts-2',
        title: '2. Headless Service 提供專屬 DNS (postgres-0.postgres...)',
        description:
          '搭配 clusterIP: None 的 Headless Service，CoreDNS 不會做單一虛擬 IP 輪詢，而是直接回傳每個副本的固定網域名稱：postgres-0.postgres-headless.db.svc.cluster.local。',
        keyPoints: [{ label: '穩定網路識別', value: '就算 Pod 重建換了 IP，DNS 名稱依然不變' }],
        messages: [
          {
            id: 'sts-m2',
            name: 'Bind DNS: postgres-0.postgres-headless',
            timestamp: '0.020s',
            fromNode: 'svc',
            toNode: 'pod0',
            path: ['svc', 'pod0'],
            color: 'dns',
            summary: '每個 Pod 獲得獨立可定址之 FQDN',
            apiEndpoint: 'CoreDNS SRV / A Record per Ordinal',
            kubectlCmd: 'kubectl run -it --rm dns --image=busybox -- nslookup postgres-0.postgres-headless',
            ...mYaml('Headless Service', ['kind: Service', 'metadata:', '  name: postgres-headless', 'spec:', '  clusterIP: None', '  selector:', '    app: postgres'], 'clusterIP: None 讓應用程式直接連向特定副本'),
          },
        ],
      },
      {
        id: 'sts-3',
        title: '3. VolumeClaimTemplates 綁定一對一專屬 PVC 磁碟',
        description:
          '每個副本都由 volumeClaimTemplates 自動生成獨立的 PVC（data-postgres-0、data-postgres-1）。即使 Pod 被刪除或飄移到其他節點重建，K8s 仍會把原本專屬那顆磁碟重新掛回來，縮容時也不會自動刪毀資料！',
        keyPoints: [{ label: '資料持久化保證', value: 'Pod 消失 ≠ PVC 刪除' }],
        messages: [
          {
            id: 'sts-m3',
            name: 'Mount Exclusive PVC data-postgres-0',
            timestamp: '0.040s',
            fromNode: 'pod0',
            toNode: 'pvc0',
            path: ['pod0', 'pvc0'],
            color: 'storage',
            summary: '重新掛載原本專屬的持久化磁碟，資料零遺失',
            apiEndpoint: 'volumeClaimTemplates -> PersistentVolumeClaim',
            kubectlCmd: 'kubectl get pvc -n db',
            ...mYaml('VolumeClaimTemplate', ['volumeClaimTemplates:', '  - metadata:', '      name: data', '    spec:', '      accessModes: ["ReadWriteOnce"]', '      resources:', '        requests:', '          storage: 50Gi'], '每個序號副本擁有彼此隔離的獨立磁碟'),
          },
        ],
      },
    ],
    overview: {
      summary:
        'StatefulSet 專為資料庫（PostgreSQL、MySQL）、分散式訊息佇列（Kafka）與 ZooKeeper/Redis 叢集設計，提供有序啟停、穩定不變的主機名稱與 DNS，以及與序號永久綁定的獨立 PVC 儲存卷。',
      layer: 'Workloads 有狀態管理',
      apiGroup: 'apps/v1 (StatefulSet)',
      keyComponents: ['Ordered Ordinal Index', 'Headless Service', 'volumeClaimTemplates'],
      bestPractices: ['搭配 PodDisruptionBudget (PDB) 避免節點維護同時下線過多資料庫副本', '複雜資料庫建議使用成熟 Operator 管理主從切換與備份'],
      docsLinks: [{ title: 'StatefulSets', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/' }],
    },
  },
  {
    id: 'daemonset',
    name: 'DaemonSet 節點代理',
    fullName: 'DaemonSet Cluster-wide Node Daemon',
    subtitle: '每台 Worker Node 自動執行恰好一個副本（日誌/監控/CNI）',
    category: 'workloads',
    badge: 'apps/v1',
    nodes: [
      { id: 'ctrl', label: 'DaemonSet Ctrl', kind: 'controller', x: -2.4, y: 0.2 },
      { id: 'n1', label: 'Node 01', sublabel: 'fluent-bit', kind: 'node', x: 0.4, y: -0.9 },
      { id: 'n2', label: 'Node 02', sublabel: 'fluent-bit', kind: 'node', x: 0.4, y: 0.9 },
      { id: 'n3', label: '新加入 Node 03', sublabel: '自動佈署', kind: 'node', x: 2.5, y: 0.0 },
    ],
    links: [
      { from: 'ctrl', to: 'n1', style: 'solid' },
      { from: 'ctrl', to: 'n2', style: 'solid' },
      { from: 'ctrl', to: 'n3', style: 'dashed' },
    ],
    steps: [
      {
        id: 'ds-1',
        title: '1. 每台符合條件的節點自動執行一個代理 Pod',
        description:
          'DaemonSet 不設定 replicas 數量，而是確保叢集中每台匹配的 Node 上恰好跑著 1 個代理 Pod（例如 Fluent Bit 收集日誌、Prometheus Node Exporter 監控指標、Cilium/Calico CNI 網路外掛）。',
        keyPoints: [
          { label: '典型用途', value: 'Log Collector、Metrics Agent、CNI、CSI Node Plugin' },
        ],
        messages: [
          {
            id: 'ds-m1',
            name: 'Ensure 1 Pod per Node (nodeAffinity)',
            timestamp: '0.000s',
            fromNode: 'ctrl',
            toNode: 'n1',
            path: ['ctrl', 'n1'],
            color: 'schedule',
            summary: '為現有節點各配置一個監控代理 Pod',
            apiEndpoint: 'POST /apis/apps/v1/namespaces/monitoring/daemonsets',
            kubectlCmd: 'kubectl get ds -A',
            ...mYaml('DaemonSet Spec', ['kind: DaemonSet', 'metadata:', '  name: fluent-bit', 'spec:', '  selector:', '    matchLabels:', '      name: fluent-bit'], 'DaemonSet 會自動加上 nodeAffinity 綁定各節點'),
          },
        ],
      },
      {
        id: 'ds-2',
        title: '2. 叢集擴容新節點時自動補派，縮容時自動清除',
        description:
          '當 Cluster Autoscaler 新增了 Node 03，DaemonSet Controller 立刻建立對應 Pod 並容忍尚未就緒的 Taint，確保新節點一上線就具備網路與日誌收集能力。',
        keyPoints: [{ label: 'Control Plane 容忍', value: '系統級 DaemonSet 可加 tolerations 跑在 Master 節點' }],
        messages: [
          {
            id: 'ds-m2',
            name: 'Auto-Deploy → New Node 03',
            timestamp: '0.030s',
            fromNode: 'ctrl',
            toNode: 'n3',
            path: ['ctrl', 'n3'],
            color: 'watch',
            summary: '偵測到新 Node 加入立即自動派發代理容器',
            apiEndpoint: 'DaemonSet Controller Reconcile',
            kubectlCmd: 'kubectl get pods -n kube-system -l k8s-app=kube-proxy -o wide',
            ...mYaml('Tolerations', ['tolerations:', '  - operator: Exists', '    effect: NoSchedule'], '允許在控制平面或特殊節點上運行系統代理'),
          },
        ],
      },
    ],
    overview: {
      summary:
        'DaemonSet 確保所有（或符合 nodeSelector 的部分）節點各運行單一副本，隨節點增減自動擴縮，是建構叢集基礎設施層（CNI、CSI、監控、日誌採集）的標準模式。',
      layer: 'Workloads 節點基礎設施',
      apiGroup: 'apps/v1 (DaemonSet)',
      keyComponents: ['DaemonSet Controller', 'nodeAffinity', 'Tolerations'],
      bestPractices: ['利用 nodeSelector 限制特定 DaemonSet 只跑在 GPU 節點或儲存節點'],
      docsLinks: [{ title: 'DaemonSet', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/daemonset/' }],
    },
  },
  {
    id: 'job-cronjob',
    name: 'Job & CronJob 批次排程',
    fullName: 'Batch Jobs, Completions, Parallelism & CronJobs',
    subtitle: '執行至完成的一次性任務與定時排程工作',
    category: 'workloads',
    badge: 'batch/v1',
    nodes: [
      { id: 'cron', label: 'CronJob Ctrl', sublabel: '0 2 * * *', kind: 'controller', x: -2.4, y: 0.3 },
      { id: 'job', label: 'Job (batch/v1)', sublabel: 'completions: 3', kind: 'scheduler', x: 0.0, y: 0.1 },
      { id: 'pod', label: 'Worker Pod', sublabel: 'exit 0 Completed', kind: 'pod', x: 2.4, y: -0.3 },
    ],
    links: [
      { from: 'cron', to: 'job', style: 'solid' },
      { from: 'job', to: 'pod', style: 'solid' },
    ],
    steps: [
      {
        id: 'job-1',
        title: '1. CronJob 依排程建立 Job 物件',
        description:
          'CronJob 類似 Linux crontab，時間一到便建立一個 Job 物件，並可設定 concurrencyPolicy（Allow / Forbid / Replace）控制上次任務還沒跑完時是否重疊執行。',
        keyPoints: [
          { label: '排程語法', value: 'schedule: "0 2 * * *" (每日凌晨 2 點)' },
          { label: '重疊策略', value: 'concurrencyPolicy: Forbid 防止資料庫備份撞車' },
        ],
        messages: [
          {
            id: 'job-m1',
            name: 'CronJob Trigger → Create Job',
            timestamp: '0.000s',
            fromNode: 'cron',
            toNode: 'job',
            path: ['cron', 'job'],
            color: 'schedule',
            summary: '到達排程時間，自動產生批次 Job 實例',
            apiEndpoint: 'POST /apis/batch/v1/namespaces/ops/jobs',
            kubectlCmd: 'kubectl get cronjobs,jobs -n ops',
            ...mYaml('CronJob Spec', ['apiVersion: batch/v1', 'kind: CronJob', 'spec:', '  schedule: "0 2 * * *"', '  concurrencyPolicy: Forbid'], '支援 timeZone: Asia/Taipei 時區設定'),
          },
        ],
      },
      {
        id: 'job-2',
        title: '2. Job 確保足夠數量 Pod 成功 Exit 0 完成',
        description:
          '不像 Deployment 期望 Pod 永遠不停止，Job 的 restartPolicy 設為 OnFailure 或 Never。若失敗則依 backoffLimit 重試；成功達到 completions 目標即標記 Complete。',
        keyPoints: [
          { label: 'completions / parallelism', value: '總需完成數 / 同時併發數' },
          { label: 'ttlSecondsAfterFinished', value: '任務結束後自動清理避免堆積大量 Completed Pod' },
        ],
        messages: [
          {
            id: 'job-m2',
            name: 'Pod Exit 0 (Job Succeeded)',
            timestamp: '0.050s',
            fromNode: 'pod',
            toNode: 'job',
            path: ['pod', 'job'],
            color: 'traffic',
            summary: '工作完成退出，Job 狀態標記 Complete',
            apiEndpoint: 'Job Status: Complete',
            kubectlCmd: 'kubectl create job manual-bak --from=cronjob/db-backup',
            ...mYaml('Job Spec', ['kind: Job', 'spec:', '  completions: 3', '  parallelism: 2', '  backoffLimit: 4', '  ttlSecondsAfterFinished: 3600'], '最多同時跑 2 個直到累積 3 次成功'),
          },
        ],
      },
    ],
    overview: {
      summary:
        'Job 與 CronJob 處理有限時間的批次運算、資料庫備份、DB Schema Migration 與報表匯出任務，提供重試上限（backoffLimit）、活躍逾時（activeDeadlineSeconds）與完成後自動清除（TTL）機制。',
      layer: 'Workloads 批次與排程',
      apiGroup: 'batch/v1 (Job / CronJob)',
      keyComponents: ['CronJob Controller', 'Job Controller', 'backoffLimit'],
      bestPractices: ['務必設定 ttlSecondsAfterFinished 避免數千個歷史 Completed Pod 拖慢 apiserver', '使用 concurrencyPolicy: Forbid 保護不可重入的排程工作'],
      docsLinks: [{ title: 'Jobs', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/job/' }],
    },
  },
  {
    id: 'hpa-vpa',
    name: 'HPA & VPA 自動擴縮',
    fullName: 'Horizontal & Vertical Pod Autoscaler',
    subtitle: 'Metrics Server 採樣與副本數彈性計算公式',
    category: 'workloads',
    badge: 'autoscaling/v2',
    nodes: [
      { id: 'pod', label: 'App Pods (x2)', sublabel: 'CPU 160m/200m', kind: 'pod', x: -2.4, y: 0.4 },
      { id: 'metrics', label: 'Metrics Server', sublabel: '15s 採樣', kind: 'metrics', x: -0.2, y: -0.8 },
      { id: 'ctrl', label: 'HPA Controller', sublabel: 'autoscaling/v2', kind: 'controller', x: 0.2, y: 0.6 },
      { id: 'api', label: 'Deployment Scale', sublabel: 'replicas: 2 → 4', kind: 'apiserver', x: 2.5, y: 0.0 },
    ],
    links: [
      { from: 'pod', to: 'metrics', style: 'dashed' },
      { from: 'metrics', to: 'ctrl', style: 'solid' },
      { from: 'ctrl', to: 'api', style: 'solid' },
    ],
    steps: [
      {
        id: 'hpa-1',
        title: '1. Metrics Server 從 kubelet 彙整即時 CPU/Memory 用量',
        description:
          'HPA 每 15 秒向 Metrics Server 查詢目標 Deployment 所有 Pod 的目前 CPU/記憶體使用率（相對於 containers[].resources.requests 的百分比），或查詢自訂 QPS 指標。',
        keyPoints: [
          { label: '必要前提', value: 'Pod 必須設定 resources.requests.cpu，否則 HPA 無法算百分比！' },
        ],
        messages: [
          {
            id: 'hpa-m1',
            name: 'Fetch CPU Utilization (80%)',
            timestamp: '0.000s',
            fromNode: 'metrics',
            toNode: 'ctrl',
            path: ['metrics', 'ctrl'],
            color: 'watch',
            summary: '回報目前平均 CPU 使用率達 requests 的 80%（目標為 50%）',
            apiEndpoint: 'GET /apis/metrics.k8s.io/v1beta1/namespaces/prod/pods',
            kubectlCmd: 'kubectl top pods -n prod',
            ...mYaml('HPA v2 Spec', ['apiVersion: autoscaling/v2', 'kind: HorizontalPodAutoscaler', 'spec:', '  minReplicas: 2', '  maxReplicas: 10', '  metrics:', '    - type: Resource', '      resource:', '        name: cpu', '        target:', '          type: Utilization', '          averageUtilization: 50'], '目標維持 CPU 平均 50% 利用率'),
          },
        ],
      },
      {
        id: 'hpa-2',
        title: '2. 套用公式算出期望副本數並調大 Deployment',
        description:
          '公式：desiredReplicas = ceil[ currentReplicas × (currentMetric / desiredMetric) ] = ceil[ 2 × (80 / 50) ] = ceil(3.2) = 4。HPA 立即呼叫 Deployment /scale 將副本擴增至 4 個。',
        keyPoints: [
          { label: '防震盪機制', value: '縮容預設有 5 分鐘 stabilizationWindow 避免流量抖動頻繁縮放' },
        ],
        messages: [
          {
            id: 'hpa-m2',
            name: 'Scale Deployment: 2 → 4 Replicas',
            timestamp: '0.025s',
            fromNode: 'ctrl',
            toNode: 'api',
            path: ['ctrl', 'api'],
            color: 'api',
            summary: '依公式自動擴容至 4 個副本消化高峰流量',
            apiEndpoint: 'PUT /apis/apps/v1/namespaces/prod/deployments/api/scale',
            kubectlCmd: 'kubectl get hpa -w',
            ...mYaml('HPA Calculation', ['currentReplicas: 2', 'currentCPU: 80%', 'targetCPU: 50%', 'desiredReplicas: 4 # ceil(2 * 80/50)'], '若叢集節點空間不足可串接 Cluster Autoscaler / Karpenter 加開主機'),
          },
        ],
      },
    ],
    overview: {
      summary:
        'HPA（水平自動擴縮）根據 CPU、記憶體或自訂 QPS 指標自動加減 Pod 副本數；VPA（垂直自動擴縮）則自動調整單個 Pod 的 CPU/Memory Requests 建議值。兩者不應同時基於同一個 CPU 指標作用於同一 Deployment，以免互相干擾。',
      layer: 'Workloads 彈性調度',
      apiGroup: 'autoscaling/v2',
      keyComponents: ['HPA Controller', 'Metrics Server', 'VPA Recommender', 'Cluster Autoscaler'],
      bestPractices: ['設定 behavior.scaleDown.stabilizationWindowSeconds 避免尖峰剛過就太快縮容'],
      docsLinks: [{ title: 'Horizontal Pod Autoscaling', url: 'https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/' }],
    },
  },
];
