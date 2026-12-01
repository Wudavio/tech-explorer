import type { K8sLabDef } from '../../types/k8s';

export const K8S_LABS: K8sLabDef[] = [
  {
    id: 1,
    labId: 'deployment-rollout',
    unit: '工作負載實戰',
    title: '01 Deployment 滾動更新與一鍵回滾',
    subtitle: '實際調整 maxSurge / maxUnavailable 觀察新舊 ReplicaSet 交替與零停機回滾',
    duration: '5 分鐘',
    objectives: [
      '體會為何 maxUnavailable: 0 能確保任何瞬間都有足額健康 Pod 提供服務',
      '模擬新版 v2 發生 Crash 時如何安全暫停並秒級回滾至 v1',
    ],
    concepts: [
      {
        heading: '雙 ReplicaSet 漸進替換',
        body: 'Deployment 不會就地覆蓋運行中的 Pod，而是透過建立新版 ReplicaSet 並逐步調高新版副本數、同時調降舊版副本數，確保服務全程不中斷。',
        tip: '設定 maxUnavailable: 0 + maxSurge: 1 是線上高可用 API 的黃金標準。',
      },
    ],
    labHint: '點擊「推進升級步驟」體驗安全發布，或切換「模擬 v2 映像異常」測試自動卡住保護與一鍵回滾！',
    quiz: [
      {
        question: '若想保證滾動更新期間任何時刻健康 Pod 數都不低於 3 個（replicas=3），應如何設定？',
        options: ['maxUnavailable: 0, maxSurge: 1', 'maxUnavailable: 100%', '使用 Recreate 策略'],
        correctIndex: 0,
        explanation: 'maxUnavailable: 0 強迫必須先啟動並通過新版 Readiness，才能殺掉舊版 Pod。',
      },
      {
        question: '發現剛推上去的 v2 版本出現嚴重錯誤，最快恢復舊版的方法是什麼？',
        options: ['重新跑完整 CI/CD', 'kubectl rollout undo deploy/<name>', '手動刪除整個 Deployment'],
        correctIndex: 1,
        explanation: 'Deployment 保留了舊版 ReplicaSet，rollout undo 可立即切回。',
      },
    ],
  },
  {
    id: 2,
    labId: 'scheduler-scoring',
    unit: '排程器實驗室',
    title: '02 kube-scheduler 節點過濾與計分',
    subtitle: '測試 CPU 請求、Taint 污點與節點計分如何決定 Pod 最終落腳處',
    duration: '6 分鐘',
    objectives: [
      '區分 Filtering（硬性篩選淘汰）與 Scoring（候選節點打分數）兩階段',
      '驗證沒加 Toleration 時 Pod 如何被 Tainted 節點拒絕',
    ],
    concepts: [
      {
        heading: 'Scheduling Pipeline',
        body: 'Scheduler 依據 Pod 的 resources.requests（不是 limits！）檢查節點可用資源，並檢查 Taint/Affinity 條件，通過者才進入計分比較。',
      },
    ],
    labHint: '調整 Pod 申請的 CPU 大小與是否攜帶 GPU Toleration，即時觀察三台 Node 的篩選與得分變化。',
    quiz: [
      {
        question: 'kube-scheduler 計算節點資源是否足夠容納新 Pod 時，是看哪個欄位？',
        options: ['resources.limits', 'resources.requests', '目前即時實際用量'],
        correctIndex: 1,
        explanation: '排程器以資源保留宣告 requests 為準。',
      },
      {
        question: 'Node 1 帶有 gpu=true:NoSchedule 污點，但所有其他節點資源都滿了，沒加 Toleration 的 Pod 會如何？',
        options: ['硬塞進 Node 1', '停在 Pending 狀態並產生 FailedScheduling 事件', '自動加上 Toleration'],
        correctIndex: 1,
        explanation: 'NoSchedule 是硬性 Filter 條件，未容忍就絕不排入。',
      },
    ],
  },
  {
    id: 3,
    labId: 'probes-endpoints',
    unit: '穩定性實驗室',
    title: '03 Readiness vs Liveness 與流量摘除',
    subtitle: '模擬資料庫斷線或死鎖時，兩種探針對 Service Endpoints 與重啟的影響',
    duration: '5 分鐘',
    objectives: [
      '分辨 ReadinessProbe（摘除流量）與 LivenessProbe（重啟容器）的作用',
      '理解為何 Liveness 不應依賴外部資料庫',
    ],
    concepts: [
      {
        heading: '止血 vs 重啟',
        body: 'Readiness 失敗只把 Pod 從 EndpointSlice 移除，不再分派新流量；Liveness 失敗才會觸發 kubelet 殺掉重啟容器。',
      },
    ],
    labHint: '分別點擊「觸發 Readiness 失敗」與「觸發 Liveness 失敗」，觀察下方 Service 轉發名單與 Pod 重啟計數變化。',
    quiz: [
      {
        question: '當 Pod 的 readinessProbe 連續失敗時，K8s 會做什麼處理？',
        options: ['立刻重啟 Pod', '將該 Pod IP 從 Service Endpoints 移除（暫停收流量），但不重啟容器', '刪除 Deployment'],
        correctIndex: 1,
        explanation: '這讓暫時過載或預熱中的 Pod 不會收到外部請求。',
      },
      {
        question: '把檢查外部 Redis 連線寫進 livenessProbe 會造成什麼災難？',
        options: ['Redis 閃斷時導致所有應用 Pod 一起雪崩重啟', '完全沒影響', '加速 Redis 恢復'],
        correctIndex: 0,
        explanation: 'Liveness 應只檢查進程本身是否活著，依賴檢查應放 Readiness。',
      },
    ],
  },
  {
    id: 4,
    labId: 'hpa-autoscale',
    unit: '彈性擴縮實驗室',
    title: '04 HPA 水平自動擴縮公式模擬',
    subtitle: '調整即時流量與目標 CPU 使用率，實測 ceil(replicas × current / target)',
    duration: '5 分鐘',
    objectives: [
      '掌握 HPAv2 核心計算公式與 min/maxReplicas 上下界',
      '理解為何未設 CPU requests 會導致 HPA 無法運作',
    ],
    concepts: [
      {
        heading: '擴縮容數學邏輯',
        body: 'HPA 會定期將目前所有副本平均指標除以目標指標來決定理想副本數，並限制在 minReplicas 與 maxReplicas 之間。',
      },
    ],
    labHint: '拖動目前每 Pod 平均 CPU 負載滑桿與目標門檻，觀察建議擴縮出的 Pod 數量變化。',
    quiz: [
      {
        question: '目前有 2 個副本、平均 CPU 為 90%，HPA 目標設為 45%，期望副本數會算成幾個？',
        options: ['3 個', '4 個（2 × 90 / 45 = 4）', '6 個'],
        correctIndex: 1,
        explanation: 'ceil(2 × 90 / 45) = 4 個副本。',
      },
      {
        question: '為什麼剛部署完常看到 kubectl get hpa 的 TARGETS 顯示 <unknown>/50%？',
        options: ['Pod 忘記設定 resources.requests.cpu 或未安裝 Metrics Server', 'HPA 只支援 StatefulSet', 'Node 太多'],
        correctIndex: 0,
        explanation: '計算百分比需要 Metrics Server 回報用量且容器必須定義 requests.cpu。',
      },
    ],
  },
  {
    id: 5,
    labId: 'netpol-firewall',
    unit: '網路安全實驗室',
    title: '05 NetworkPolicy 零信任防火牆測試',
    subtitle: '即時開關 Default-Deny 與 Pod 標籤白名單，測試誰能連通 DB 5432',
    duration: '6 分鐘',
    objectives: [
      '理解「預設全通」與「套用 Default Deny 後轉為白名單」的機制',
      '模擬不同 Namespace / Label 來源連線是否被 CNI 放行',
    ],
    concepts: [
      {
        heading: '白名單聯集規則',
        body: '只要有一條生效的 NetworkPolicy 選中了目標 Pod，該方向未明確允許的流量就會被全部攔截。',
      },
    ],
    labHint: '開啟「Default Deny Ingress」後，切換是否放行 `role=frontend` 標籤與 Port 5432，測試三種來源 Pod 的連線結果。',
    quiz: [
      {
        question: '在沒有建立任何 NetworkPolicy 的預設 K8s 叢集中，不同 Namespace 的 Pod 可以互連嗎？',
        options: ['不行，預設隔離', '可以，預設全叢集完全互通', '只能透過 Ingress'],
        correctIndex: 1,
        explanation: 'K8s 預設採開放網路模型，必須明確建立 NetworkPolicy 才會隔離。',
      },
      {
        question: '若替 Pod 設定了嚴格的 Egress 限制卻沒加 Port 53 規則，會發生什麼問題？',
        options: ['無法解析任何 Service 與外部網域名稱 (CoreDNS 查詢被擋)', 'CPU 飆高', '磁碟唯讀'],
        correctIndex: 0,
        explanation: 'Pod 對 CoreDNS 的 UDP/TCP 53 查詢也屬於 Egress 流量，必須放行。',
      },
    ],
  },
  {
    id: 6,
    labId: 'rbac-cani',
    unit: '權限稽核實驗室',
    title: '06 RBAC 權限模擬 (kubectl auth can-i)',
    subtitle: '配置 Role / ClusterRole 與 Verb 動作，即時驗證請求允許或拒絕',
    duration: '5 分鐘',
    objectives: [
      '體會 RBAC 純白名單（無 Deny 規則）的計算邏輯',
      '區分單一 Namespace 範圍與全叢集範圍權限綁定',
    ],
    concepts: [
      {
        heading: '四要素比對',
        body: 'Subject（誰）+ Namespace（哪裡）+ Resource（什麼資源）+ Verb（做什麼動作）全部匹配才放行。',
      },
    ],
    labHint: '勾選 Role 允許的動詞與資源，點擊模擬不同指令，查看 `kubectl auth can-i` 回傳 yes 或 no。',
    quiz: [
      {
        question: '把一個 ClusterRole 透過「RoleBinding」綁定在 prod 命名空間給某個 ServiceAccount，該帳號擁有哪裡的權限？',
        options: ['全叢集所有命名空間', '僅限 prod 命名空間內', '沒有任何權限'],
        correctIndex: 1,
        explanation: 'RoleBinding 會將所引用 ClusterRole 的權限邊界限縮在該命名空間內，這是官方推薦的複用技巧！',
      },
      {
        question: '在開發團隊上線前，可以用哪個指令快速模擬檢查某帳號是否有刪除 Pod 的權限？',
        options: ['kubectl auth can-i delete pods --as=system:serviceaccount:dev:app', 'kubectl ping rbac', 'kubectl top roles'],
        correctIndex: 0,
        explanation: 'kubectl auth can-i 搭配 --as 可模擬任何使用者或 ServiceAccount 的權限。',
      },
    ],
  },
  {
    id: 7,
    labId: 'qos-oom',
    unit: '資源管理實驗室',
    title: '07 QoS 等級與 OOMKill 驅逐順序',
    subtitle: '設定容器 requests/limits，模擬節點記憶體耗盡時的存活優先序',
    duration: '5 分鐘',
    objectives: [
      '正確判斷 Guaranteed、Burstable 與 BestEffort 三種 QoS 等級',
      '了解記憶體超用觸發 OOMKilled (Exit Code 137) 的風險',
    ],
    concepts: [
      {
        heading: '三級優先權',
        body: '節點記憶體不足時，BestEffort 最先被驅逐，其次是超用記憶體比例最高的 Burstable，Guaranteed 獲得最高保護。',
      },
    ],
    labHint: '調整三個 Pod 的記憶體設定並按下「模擬節點 OOM 壓力」，觀察誰會第一個遭到 OOMKill 驅逐。',
    quiz: [
      {
        question: '一個 Pod 有 2 個容器，只有第 1 個設了 requests == limits，第 2 個沒設，該 Pod 的 QoS 等級為何？',
        options: ['Guaranteed', 'Burstable（所有容器都必須滿足 requests==limits 才是 Guaranteed）', 'BestEffort'],
        correctIndex: 1,
        explanation: '必須 Pod 內每一個容器都明確設定 CPU 與 Memory 的 requests 等於 limits。',
      },
      {
        question: '看到容器退出碼為 137 且 Reason 為 OOMKilled，代表什麼意思？',
        options: ['容器記憶體使用超過了 limits 被 Linux OOM Killer 終止', '網路斷線', '映像檔損毀'],
        correctIndex: 0,
        explanation: '137 = 128 + 9 (SIGKILL)，由核心 cgroups 記憶體上限觸發。',
      },
    ],
  },
  {
    id: 8,
    labId: 'etcd-quorum',
    unit: '高可用實驗室',
    title: '08 etcd Raft Quorum 多數決模擬器',
    subtitle: '切換 3 節點與 5 節點叢集並模擬故障，觀察何時還能寫入、何時鎖定唯讀',
    duration: '5 分鐘',
    objectives: [
      '熟記 Quorum = ⌊N/2⌋ + 1 公式',
      '理解為何 4 節點叢集跟 3 節點一樣只能容錯 1 台',
    ],
    concepts: [
      {
        heading: '奇數節點鐵則',
        body: 'Raft 必須獲得嚴格過半數節點同意才能提交寫入，寧可進入唯讀拒絕寫入也絕不允許雙邊各自運作造成腦裂。',
      },
    ],
    labHint: '切換 etcd 總節點數（3 / 4 / 5 台），點擊將不同節點設為「離線故障」，觀察 Quorum 狀態與叢集可寫性。',
    quiz: [
      {
        question: '一個 5 節點的 etcd 叢集，最多可以容忍幾台節點同時故障而不影響正常讀寫？',
        options: ['1 台', '2 台（Quorum 需 3 台，5 - 2 = 3）', '3 台'],
        correctIndex: 1,
        explanation: '5 台過半數為 3 台，因此容錯上限為 2 台。',
      },
      {
        question: '當 etcd 失去 Quorum 多數決時，叢集中已經在 Worker Node 跑著的應用 Pod 會立刻全部停擺嗎？',
        options: ['會全部立刻被殺掉', '現有已運作的應用流量仍繼續跑，但控制平面無法建立/調度/更新任何資源', '會自動清空磁碟'],
        correctIndex: 1,
        explanation: '資料平面（Pod 與 kube-proxy 既有規則）在短暫失聯期間仍可繼續服務。',
      },
    ],
  },
  {
    id: 9,
    labId: 'ingress-canary',
    unit: '流量工程實驗室',
    title: '09 Ingress / Gateway 金絲雀權重分流',
    subtitle: '動態調整 v1 與 v2 權重比例，發送 100 筆模擬請求驗證精確分流',
    duration: '5 分鐘',
    objectives: [
      '掌握 HTTPRoute backendRefs weight 權重金絲雀發布流程',
      '比較「副本數比例粗估分流」與「L7 權重精確分流」的差異',
    ],
    concepts: [
      {
        heading: '低風險漸進發布',
        body: '透過 Gateway API HTTPRoute 的 weight 設定，即使 v2 只開 1 個 Pod 也能先只放行 5% 線上真實流量觀察錯誤率，確認無誤再逐步調升至 100%。',
      },
    ],
    labHint: '調整 v2 權重（例如 10% 或 30%）並點擊「發送 100 筆模擬流量」，觀察實際命中 v1 與 v2 的分佈統計。',
    quiz: [
      {
        question: '為什麼使用傳統單一 ClusterIP Service 很難做到「僅導 2% 流量到新版」？',
        options: ['因為 L4 Service 只能依副本數量平均分流，開 1 個新版對 9 個舊版最少就是 10%', '因為 ClusterIP 不支援 TCP', '因為 DNS 不支援'],
        correctIndex: 0,
        explanation: 'L7 Gateway API / Service Mesh 才能獨立於 Pod 數量做精細百分比權重切割。',
      },
      {
        question: '除了百分比權重外，金絲雀測試也常依據什麼做「內部員工搶先測」？',
        options: ['HTTP Header（如 X-Canary: true）或 Cookie 路由比對', '隨機 MAC 位址', 'TTL 數值'],
        correctIndex: 0,
        explanation: 'Header-based routing 讓 QA 與內部人員先測新版而不影響一般用戶。',
      },
    ],
  },
  {
    id: 10,
    labId: 'troubleshoot-clinic',
    unit: '故障除錯實戰',
    title: '10 線上故障排錯診所（4 大實戰案例）',
    subtitle: '面對 Pending、ImagePullBackOff、CrashLoopBackOff 與 Service 502，選出正確指令與解方',
    duration: '7 分鐘',
    objectives: [
      '建立看到異常狀態後第一時間要下的正確診斷指令直覺',
      '熟悉四大高頻線上故障的根本原因與修復手法',
    ],
    concepts: [
      {
        heading: '快速定位口訣',
        body: 'Pending 看 describe Events；ImagePullBackOff 查映像與 PullSecret；CrashLoop 看 logs --previous 與 ExitCode；連不通看 get endpoints 與 targetPort。',
      },
    ],
    labHint: '切換 4 個真實診所病例，閱讀事件日誌並選出最準確的根因修復方案！',
    quiz: [
      {
        question: 'Pod 狀態卡在 Pending 時，執行 kubectl logs <pod> 通常會看到什麼？',
        options: ['看到完整錯誤堆疊', '什麼都看不到，因為容器尚未排程與啟動，應改看 kubectl describe pod', '看到 etcd 密碼'],
        correctIndex: 1,
        explanation: 'Pending 階段容器還沒建立，診斷資訊全在 describe 的 Events 裡。',
      },
      {
        question: '執行 kubectl get endpointslices -l kubernetes.io/service-name=my-svc 發現沒有任何 endpoint，最常見的兩個原因是？',
        options: ['Service selector 標籤打錯，或對應 Pod 的 readinessProbe 未通過', '硬碟滿了', 'TLS 憑證沒加密'],
        correctIndex: 0,
        explanation: 'Selector 不匹配或 Pod NotReady 都會導致 Endpoints 為空。',
      },
    ],
  },
];
