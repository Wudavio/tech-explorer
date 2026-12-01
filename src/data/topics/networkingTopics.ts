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

export const NETWORKING_TOPICS: K8sTopicDef[] = [
  {
    id: 'pod-networking-cni',
    name: 'Pod 網路與 CNI',
    fullName: 'Kubernetes Network Model, veth Pairs & CNI (Calico/Cilium)',
    subtitle: '每個 Pod 都有唯一 IP，無須 NAT 跨節點直連',
    category: 'networking',
    badge: 'CNI',
    nodes: [
      { id: 'pod1', label: 'Pod A (10.244.1.5)', kind: 'pod', x: -2.4, y: 0.4 },
      { id: 'n1', label: 'Node 1 (veth/eBPF)', kind: 'node', x: -0.7, y: 0.1 },
      { id: 'n2', label: 'Node 2 (Overlay/BGP)', kind: 'node', x: 0.9, y: -0.1 },
      { id: 'pod2', label: 'Pod B (10.244.2.9)', kind: 'pod', x: 2.5, y: -0.3 },
    ],
    links: [
      { from: 'pod1', to: 'n1', style: 'solid' },
      { from: 'n1', to: 'n2', style: 'solid' },
      { from: 'n2', to: 'pod2', style: 'solid' },
    ],
    steps: [
      {
        id: 'cni-1',
        title: '1. K8s 網路模型三大鐵則 & veth pair',
        description:
          'K8s 規定任何兩個 Pod 無論是否在同一台節點都必須能以彼此真實 IP 直接互通，不經過 NAT。本機透過一對 veth 虛擬網卡將 Pod 內部 eth0 連接到宿主機網路命名空間。',
        keyPoints: [
          { label: 'Pod 網段', value: '10.244.0.0/16 (每台 Node 切分 /24)' },
          { label: '常見 CNI', value: 'Cilium (eBPF)、Calico (BGP/VXLAN)、Flannel' },
        ],
        messages: [
          {
            id: 'cni-m1',
            name: 'Pod A → Node 1 veth0',
            timestamp: '0.000s',
            fromNode: 'pod1',
            toNode: 'n1',
            path: ['pod1', 'n1'],
            color: 'traffic',
            summary: '封包經由 veth pair 離開 Pod Network Namespace 進入宿主機',
            apiEndpoint: 'CNI ADD (IPAM 10.244.1.5/24)',
            kubectlCmd: 'kubectl get pods -o wide',
            ...mYaml('CNI Config', ['cniVersion: "1.0.0"', 'type: cilium-cni', 'ipam:', '  podCIDR: "10.244.1.0/24"'], '每台 Node 分配獨立 PodCIDR 避免 IP 衝突'),
          },
        ],
      },
      {
        id: 'cni-2',
        title: '2. 跨節點封裝 (VXLAN/Geneve) 或原生路由 (BGP)',
        description:
          'Node 1 查路由表得知 10.244.2.9 屬於 Node 2。若走 Overlay 模式，會把原始封包封裝進 VXLAN UDP 封包送給 Node 2；若走 Calico BGP 或 Cilium Direct Routing，則不封裝直接以三層 IP 送達，效能最佳。',
        keyPoints: [{ label: 'eBPF 加速', value: 'Cilium 可直接繞過繁瑣的宿主機 iptables 鏈路' }],
        messages: [
          {
            id: 'cni-m2',
            name: 'Cross-Node Forward → Pod B (10.244.2.9)',
            timestamp: '0.006s',
            fromNode: 'n1',
            toNode: 'pod2',
            path: ['n1', 'n2', 'pod2'],
            color: 'traffic',
            summary: '封包保有原始 SrcIP 10.244.1.5 送達 Pod B',
            apiEndpoint: 'Node1 -> Node2 -> veth(Pod B)',
            kubectlCmd: 'kubectl get nodes -o jsonpath="{range .items[*]}{.metadata.name}{\' \'}{.spec.podCIDR}{\'\\n\'}{end}"',
            ...mYaml('Packet Header', ['srcIP: 10.244.1.5 (No SNAT!)', 'dstIP: 10.244.2.9', 'nodeRoute: 10.244.2.0/24 via Node2'], 'Pod B 看到的來源 IP 就是 Pod A 的真實 IP'),
          },
        ],
      },
    ],
    overview: {
      summary:
        'CNI（容器網路介面）外掛負責在 Pod 建置時分配不重複的 IP、打通跨節點平直網路（Flat Network），並支援執行 NetworkPolicy 防火牆規則。',
      layer: 'Networking 基礎連通層',
      apiGroup: 'CNI Plugin Spec',
      keyComponents: ['veth pair', 'Network Namespace', 'Cilium (eBPF) / Calico', 'PodCIDR'],
      bestPractices: ['雲端環境或高效能叢集優先選用 eBPF / 原生 VPC CNI 避免 Overlay MTU 額外開銷'],
      docsLinks: [{ title: 'Cluster Networking', url: 'https://kubernetes.io/docs/concepts/cluster-administration/networking/' }],
    },
  },
  {
    id: 'service-kubeproxy',
    name: 'Service 與 kube-proxy',
    fullName: 'ClusterIP Service, EndpointSlices & kube-proxy (iptables/IPVS/eBPF)',
    subtitle: '穩定虛擬 VIP 與自動同步後端 Pod 清單的負載平衡',
    category: 'networking',
    badge: 'core/v1',
    nodes: [
      { id: 'client', label: 'Client Pod', kind: 'pod', x: -2.4, y: 0.4 },
      { id: 'svc', label: 'Service (ClusterIP)', sublabel: '10.96.40.12:80', kind: 'service', x: -0.2, y: 0.1 },
      { id: 'p1', label: 'Backend Pod 1', sublabel: '10.244.1.11:8080', kind: 'pod', x: 2.3, y: -0.8 },
      { id: 'p2', label: 'Backend Pod 2', sublabel: '10.244.2.15:8080', kind: 'pod', x: 2.3, y: 0.8 },
    ],
    links: [
      { from: 'client', to: 'svc', style: 'solid' },
      { from: 'svc', to: 'p1', style: 'dashed' },
      { from: 'svc', to: 'p2', style: 'dashed' },
    ],
    steps: [
      {
        id: 'svc-1',
        title: '1. EndpointSlice Controller 動態追蹤 Ready Pod',
        description:
          'Pod IP 會隨重建不斷改變，Service 透過 label selector（app: order-api）自動把通過 ReadinessProbe 的 Pod IP 收錄進 EndpointSlice。',
        keyPoints: [
          { label: 'Virtual IP', value: 'ClusterIP 僅存在於網路轉發規則中，不會真正綁在某張網卡' },
          { label: 'ping ClusterIP 不通？', value: '正常現象！iptables/IPVS 只轉發指定協定與 Port' },
        ],
        messages: [
          {
            id: 'svc-m1',
            name: 'EndpointSlice Sync (2 Ready Endpoints)',
            timestamp: '0.000s',
            fromNode: 'svc',
            toNode: 'p1',
            path: ['svc', 'p1'],
            color: 'watch',
            summary: '只將 Ready=True 的 Pod IP 納入負載平衡後端名單',
            apiEndpoint: 'discovery.k8s.io/v1 EndpointSlice',
            kubectlCmd: 'kubectl get endpointslices -l kubernetes.io/service-name=order-api',
            ...mYaml('Service & EndpointSlice', ['kind: Service', 'spec:', '  type: ClusterIP', '  clusterIP: 10.96.40.12', '  selector:', '    app: order-api', '  ports:', '    - port: 80', '      targetPort: 8080'], 'port 80 對外 → targetPort 8080 轉進容器'),
          },
        ],
      },
      {
        id: 'svc-2',
        title: '2. kube-proxy DNAT 隨機分發至健康後端 Pod',
        description:
          '每台節點上的 kube-proxy 監聽 Service 與 EndpointSlice 異動並更新宿主機的 iptables / IPVS（或由 Cilium eBPF 接手）。當 Client Pod 連線 10.96.40.12:80 時，封包在發送節點端就被即時 DNAT 改寫目的 IP 為其中一個健康 Pod。',
        keyPoints: [{ label: '負載平衡', value: 'iptables 採機率分流；IPVS/eBPF 支援 Round-Robin 與最小連線數' }],
        messages: [
          {
            id: 'svc-m2',
            name: 'DNAT 10.96.40.12:80 → 10.244.2.15:8080',
            timestamp: '0.012s',
            fromNode: 'client',
            toNode: 'p2',
            path: ['client', 'svc', 'p2'],
            color: 'traffic',
            summary: '透過 conntrack 紀錄連線狀態將流量送往 Pod 2，回程自動還原來源為 ClusterIP',
            apiEndpoint: 'Netfilter / IPVS DNAT Rule',
            kubectlCmd: 'kubectl get svc order-api',
            ...mYaml('DNAT Translation', ['originalDst: 10.96.40.12:80', 'translatedDst: 10.244.2.15:8080', 'conntrackEntry: ESTABLISHED'], '即使有上萬個 Service，IPVS/eBPF 仍維持 O(1) 查找效能'),
          },
        ],
      },
    ],
    overview: {
      summary:
        'Service 為短暫易變的 Pod 群組提供固定不變的虛擬 IP（ClusterIP）與 DNS 名稱，並由 kube-proxy 或 eBPF CNI 在內核層實作高效、零單點瓶頸的 L4 負載平衡。',
      layer: 'Networking 服務發現與負載平衡',
      apiGroup: 'core/v1 (Service) + discovery.k8s.io/v1 (EndpointSlice)',
      keyComponents: ['ClusterIP', 'EndpointSlice', 'kube-proxy (iptables/IPVS)', 'conntrack'],
      bestPractices: ['大型叢集（>1000 Services）建議使用 IPVS 或 Cilium eBPF 取代傳統 iptables 模式'],
      docsLinks: [{ title: 'Service', url: 'https://kubernetes.io/docs/concepts/services-networking/service/' }],
    },
  },
  {
    id: 'ingress-gateway',
    name: 'Ingress 與 Gateway API',
    fullName: 'Ingress Controller, TLS Termination & Gateway API',
    subtitle: 'L7 HTTP/HTTPS 網域路徑路由、TLS 憑證卸載與金絲雀分流',
    category: 'networking',
    badge: 'networking.k8s.io/v1',
    nodes: [
      { id: 'client', label: '外部用戶', kind: 'client', x: -2.5, y: 0.4 },
      { id: 'ing', label: 'Ingress / Envoy', sublabel: 'TLS Termination', kind: 'ingress', x: -0.4, y: 0.1 },
      { id: 'svc1', label: 'Service /api', kind: 'service', x: 1.4, y: -0.8 },
      { id: 'pod1', label: 'API Pod', kind: 'pod', x: 2.7, y: -0.8 },
      { id: 'svc2', label: 'Service /web', kind: 'service', x: 1.4, y: 0.8 },
    ],
    links: [
      { from: 'client', to: 'ing', style: 'solid' },
      { from: 'ing', to: 'svc1', style: 'solid' },
      { from: 'svc1', to: 'pod1', style: 'solid' },
      { from: 'ing', to: 'svc2', style: 'dashed' },
    ],
    steps: [
      {
        id: 'ing-1',
        title: '1. Ingress Controller 監聽路由規則並終止 HTTPS',
        description:
          '光建立 Ingress YAML 本身不會有任何作用，叢集裡必須安裝 Ingress Controller（如 NGINX Ingress、Traefik 或 Envoy Gateway）。它從 Secret 讀取 TLS 憑證終止外部 HTTPS，並依 Host 與 Path 轉送流量。',
        keyPoints: [
          { label: 'L7 能力', value: '支援 Hostname (api.example.com) 與 Path (/api) 分流' },
          { label: '憑證管理', value: '常搭配 cert-manager 自動向 Let\'s Encrypt 申請續期憑證' },
        ],
        messages: [
          {
            id: 'ing-m1',
            name: 'HTTPS GET api.example.com/v1/orders',
            timestamp: '0.000s',
            fromNode: 'client',
            toNode: 'ing',
            path: ['client', 'ing'],
            color: 'security',
            summary: '用戶連入叢集單一 L7 入口並進行 TLS 卸載',
            apiEndpoint: 'Ingress (networking.k8s.io/v1)',
            kubectlCmd: 'kubectl get ingress -A',
            ...mYaml('Ingress Rule', ['apiVersion: networking.k8s.io/v1', 'kind: Ingress', 'spec:', '  ingressClassName: nginx', '  tls:', '    - hosts: ["api.example.com"]', '      secretName: api-tls', '  rules:', '    - host: api.example.com', '      http:', '        paths:', '          - path: /v1', '            pathType: Prefix', '            backend:', '              service:', '                name: order-svc', '                port:', '                  number: 80'], '單一對外 LoadBalancer IP 即可服務數十個微服務網域'),
          },
        ],
      },
      {
        id: 'ing-2',
        title: '2. 繞過 kube-proxy 直連 Pod IP 並進階演進至 Gateway API',
        description:
          'NGINX/Envoy Ingress Controller 其實直接讀取 EndpointSlice 裡的後端 Pod IP 進行 L7 負載平衡，不需再經由 ClusterIP 多繞一跳。新一代 Gateway API 更將基礎設施（GatewayClass/Gateway）與開發者路由（HTTPRoute）權責徹底分離。',
        keyPoints: [{ label: 'Gateway API', value: '原生支援權重金絲雀分流、Header 改寫與流量鏡像' }],
        messages: [
          {
            id: 'ing-m2',
            name: 'Forward HTTP → Backend Pod',
            timestamp: '0.010s',
            fromNode: 'ing',
            toNode: 'pod1',
            path: ['ing', 'svc1', 'pod1'],
            color: 'traffic',
            summary: '附上 X-Forwarded-For 直接轉交後端 Pod 處理',
            apiEndpoint: 'gateway.networking.k8s.io/v1 HTTPRoute',
            kubectlCmd: 'kubectl get httproute -A',
            ...mYaml('Gateway API HTTPRoute', ['apiVersion: gateway.networking.k8s.io/v1', 'kind: HTTPRoute', 'spec:', '  rules:', '    - backendRefs:', '        - name: order-v1', '          weight: 90', '        - name: order-v2', '          weight: 10'], '原生標準化 90/10 Canary 金絲雀流量切分'),
          },
        ],
      },
    ],
    overview: {
      summary:
        'Ingress 與新一代 Gateway API 是 Kubernetes 的 L7 七層對外流量入口，統一處理多網域/路徑路由、HTTPS 憑證卸載、限流與金絲雀發布，避免每個服務都開昂貴的雲端 LoadBalancer。',
      layer: 'Networking L7 入口路由',
      apiGroup: 'networking.k8s.io/v1 / gateway.networking.k8s.io/v1',
      keyComponents: ['Ingress Controller', 'TLS Secret', 'cert-manager', 'Gateway / HTTPRoute'],
      bestPractices: ['新架構優先採用 Gateway API 以獲得跨供應商標準化的權重分流與跨 Namespace 路由'],
      docsLinks: [{ title: 'Gateway API', url: 'https://kubernetes.io/docs/concepts/services-networking/gateway/' }],
    },
  },
  {
    id: 'coredns',
    name: 'CoreDNS 叢集服務發現',
    fullName: 'CoreDNS, /etc/resolv.conf, ndots:5 & NodeLocal DNSCache',
    subtitle: 'FQDN 格式與為何 ndots:5 可能引發大量多餘查詢',
    category: 'networking',
    badge: 'kube-system',
    nodes: [
      { id: 'pod', label: 'App Pod', sublabel: 'ndots: 5', kind: 'pod', x: -2.4, y: 0.4 },
      { id: 'dns', label: 'CoreDNS Pods', sublabel: '10.96.0.10:53', kind: 'coredns', x: 0.0, y: 0.1 },
      { id: 'svc', label: 'Target Service', sublabel: 'db.prod.svc...', kind: 'service', x: 2.4, y: -0.3 },
    ],
    links: [
      { from: 'pod', to: 'dns', style: 'solid' },
      { from: 'dns', to: 'svc', style: 'dashed' },
    ],
    steps: [
      {
        id: 'dns-1',
        title: '1. kubelet 自動注入 /etc/resolv.conf 指向 CoreDNS',
        description:
          '每個 Pod 啟動時，kubelet 都會設定其 DNS 伺服器為 kube-dns Service IP (10.96.0.10)，並加上 search path（如 prod.svc.cluster.local、svc.cluster.local、cluster.local）及預設 options ndots:5。',
        keyPoints: [
          { label: '標準 FQDN', value: '<service>.<namespace>.svc.cluster.local' },
          { label: '同 Namespace 簡寫', value: '直接呼叫 http://order-api 即可解析' },
        ],
        messages: [
          {
            id: 'dns-m1',
            name: 'DNS Query: db.prod.svc.cluster.local',
            timestamp: '0.000s',
            fromNode: 'pod',
            toNode: 'dns',
            path: ['pod', 'dns'],
            color: 'dns',
            summary: 'Pod 透過 UDP 53 向 CoreDNS 查詢資料庫 Service 位址',
            apiEndpoint: 'CoreDNS Kubernetes Plugin (Watch Services)',
            kubectlCmd: 'kubectl exec app-pod -- cat /etc/resolv.conf',
            ...mYaml('/etc/resolv.conf', ['nameserver 10.96.0.10', 'search prod.svc.cluster.local svc.cluster.local cluster.local', 'options ndots:5'], 'CoreDNS 直接監聽 apiserver 維護所有 Service 的即時 DNS 記錄'),
          },
        ],
      },
      {
        id: 'dns-2',
        title: '2. 避坑指南：ndots:5 對外部網域的效能影響',
        description:
          '如果應用程式呼叫外部域名 api.stripe.com（只有 2 個點 < ndots 5），Pod 會先把 3 個內部 search suffix 依序拼上去查詢（A 與 AAAA 各一次，共 6 筆 NXDOMAIN），全部失敗後才真正查詢原始網域！解決方案：外部網址結尾加點（api.stripe.com.）或在 Pod 設定 dnsConfig ndots: "2"，高併發叢集亦可部署 NodeLocal DNSCache。',
        keyPoints: [{ label: '最佳化', value: 'dnsConfig ndots: 2 或使用 NodeLocal DNSCache' }],
        messages: [
          {
            id: 'dns-m2',
            name: 'CoreDNS Reply: 10.96.88.21',
            timestamp: '0.003s',
            fromNode: 'dns',
            toNode: 'pod',
            path: ['dns', 'pod'],
            color: 'traffic',
            summary: '回傳 Service ClusterIP 並快取於 Pod/節點本地端',
            apiEndpoint: 'DNS A Record Response (TTL 30s)',
            kubectlCmd: 'kubectl get configmap coredns -n kube-system -o yaml',
            ...mYaml('Pod dnsConfig', ['spec:', '  dnsConfig:', '    options:', '      - name: ndots', '        value: "2"'], '減少高 QPS 呼叫外部 API 時多出數倍的無效 DNS 查詢'),
          },
        ],
      },
    ],
    overview: {
      summary:
        'CoreDNS 是叢集內建的 DNS 服務，讓微服務可以用可讀的 Service 名稱互相發現而不必寫死 ClusterIP。了解 search domains 與 ndots:5 的行為能大幅避免高併發叢集的 DNS 延遲與 conntrack 耗盡問題。',
      layer: 'Networking 服務發現',
      apiGroup: 'UDP/TCP 53 (kube-system/kube-dns)',
      keyComponents: ['CoreDNS', 'kubernetes plugin', 'resolv.conf', 'NodeLocal DNSCache'],
      bestPractices: ['部署 NodeLocal DNSCache 作為 DaemonSet 降低跨節點 UDP DNS conntrack 壓力'],
      docsLinks: [{ title: 'DNS for Services and Pods', url: 'https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/' }],
    },
  },
  {
    id: 'network-policy',
    name: 'NetworkPolicy 微隔離',
    fullName: 'Kubernetes NetworkPolicy (Zero-Trust Pod Firewall)',
    subtitle: 'Ingress / Egress 白名單隔離與預設全拒（Default Deny）策略',
    category: 'networking',
    badge: 'networking.k8s.io/v1',
    nodes: [
      { id: 'web', label: 'Frontend Pod', sublabel: 'role: frontend', kind: 'pod', x: -2.4, y: -0.6 },
      { id: 'rogue', label: '其他命名空間 Pod', sublabel: 'ns: dev (未授權)', kind: 'client', x: -2.4, y: 0.9 },
      { id: 'db', label: 'DB Pod (受保護)', sublabel: 'role: db (5432)', kind: 'pod', x: 2.2, y: 0.1 },
    ],
    links: [
      { from: 'web', to: 'db', style: 'solid' },
      { from: 'rogue', to: 'db', style: 'dashed' },
    ],
    steps: [
      {
        id: 'np-1',
        title: '1. 預設全通 vs 套用 Default-Deny-All 零信任起手式',
        description:
          'K8s 預設所有 Namespace 所有 Pod 之間「完全互通」，如同沒有防火牆。一旦你在 Namespace 內套用只選取 {}（全部 Pod）且未開放任何規則的 NetworkPolicy，該範圍內未列在白名單的連線將立即被 CNI 阻擋。',
        keyPoints: [
          { label: '白名單疊加', value: '多條 NetworkPolicy 採聯集（Additive OR）放行' },
          { label: 'CNI 需求', value: '必須使用支援 NetworkPolicy 的 CNI（Cilium / Calico 等）' },
        ],
        messages: [
          {
            id: 'np-m1',
            name: 'Default Deny Ingress (Drop Unauthorized)',
            timestamp: '0.000s',
            fromNode: 'rogue',
            toNode: 'db',
            path: ['rogue', 'db'],
            color: 'alert',
            summary: '未授權命名空間嘗試連入 DB 5432 埠，遭 CNI eBPF/iptables 直接丟棄',
            apiEndpoint: 'NetworkPolicy Ingress Enforcement',
            kubectlCmd: 'kubectl get networkpolicy -n prod',
            ...mYaml('Default Deny Policy', ['apiVersion: networking.k8s.io/v1', 'kind: NetworkPolicy', 'metadata:', '  name: default-deny-ingress', 'spec:', '  podSelector: {}', '  policyTypes: ["Ingress"]'], '先鎖死全部入向流量，再開精準白名單'),
          },
        ],
      },
      {
        id: 'np-2',
        title: '2. 僅允許 role: frontend 存取 DB Port 5432 (+ 放行 DNS 53)',
        description:
          '撰寫精確白名單：只允許同 Namespace 中帶有 role: frontend 標籤的 Pod 連入 DB 的 TCP 5432。提醒：若同時限制 Egress（出向），別忘了放行 UDP/TCP 53 給 CoreDNS！',
        keyPoints: [{ label: '常見失誤', value: '鎖 Egress 後忘記放行 Port 53，導致服務完全找不到域名' }],
        messages: [
          {
            id: 'np-m2',
            name: 'Allow Frontend → DB:5432',
            timestamp: '0.015s',
            fromNode: 'web',
            toNode: 'db',
            path: ['web', 'db'],
            color: 'security',
            summary: '符合 podSelector 標籤的合法請求順利通過',
            apiEndpoint: 'NetworkPolicy WhiteList Match',
            kubectlCmd: 'kubectl describe netpol allow-frontend-to-db -n prod',
            ...mYaml('Allow Ingress Rule', ['kind: NetworkPolicy', 'spec:', '  podSelector:', '    matchLabels:', '      role: db', '  ingress:', '    - from:', '        - podSelector:', '            matchLabels:', '              role: frontend', '      ports:', '        - protocol: TCP', '          port: 5432'], '以標籤（Label）而非易變的 IP 定義微隔離規則'),
          },
        ],
      },
    ],
    overview: {
      summary:
        'NetworkPolicy 是 Kubernetes 原生的 L3/L4 分散式防火牆，以標籤（podSelector / namespaceSelector）宣告 Pod 之間的存取白名單，防止單一容器遭入侵後在叢集內橫向移動。',
      layer: 'Networking 零信任安全隔離',
      apiGroup: 'networking.k8s.io/v1 (NetworkPolicy)',
      keyComponents: ['podSelector', 'namespaceSelector', 'policyTypes (Ingress/Egress)'],
      bestPractices: ['每個生產 Namespace 預設加上 default-deny-ingress', '限制 Egress 時務必保留 CoreDNS Port 53 與 kube-apiserver 通訊例外'],
      docsLinks: [{ title: 'Network Policies', url: 'https://kubernetes.io/docs/concepts/services-networking/network-policies/' }],
    },
  },
  {
    id: 'nodeport-loadbalancer',
    name: 'NodePort & LoadBalancer',
    fullName: 'Service Exposure: ClusterIP → NodePort → LoadBalancer',
    subtitle: '外部公網流量如何穿過雲端負載平衡器與節點連接埠抵達 Pod',
    category: 'networking',
    badge: 'core/v1',
    nodes: [
      { id: 'client', label: '公網使用者', kind: 'client', x: -2.6, y: 0.4 },
      { id: 'lb', label: '雲端 LoadBalancer', sublabel: '34.80.12.5:80', kind: 'ingress', x: -0.9, y: 0.1 },
      { id: 'n1', label: 'Node 1 (:30080)', kind: 'node', x: 0.8, y: -0.7 },
      { id: 'pod', label: 'App Pod (on Node 2)', sublabel: '10.244.2.15:8080', kind: 'pod', x: 2.5, y: 0.4 },
    ],
    links: [
      { from: 'client', to: 'lb', style: 'solid' },
      { from: 'lb', to: 'n1', style: 'solid' },
      { from: 'n1', to: 'pod', style: 'dashed' },
    ],
    steps: [
      {
        id: 'np-lb-1',
        title: '1. 三層遞進：LoadBalancer 其實是建立在 NodePort 之上',
        description:
          '建立 type: LoadBalancer 時，K8s 會自動同時配置 ClusterIP 與全節點統一的 NodePort（預設範圍 30000–32767），再透過 Cloud Controller Manager 向 AWS/GCP/MetalLB 申請外部公網 IP 轉發進各節點的 NodePort。',
        keyPoints: [
          { label: '包含關係', value: 'LoadBalancer ⊃ NodePort ⊃ ClusterIP' },
        ],
        messages: [
          {
            id: 'nplb-m1',
            name: 'Public Traffic → LB → NodePort :30080',
            timestamp: '0.000s',
            fromNode: 'client',
            toNode: 'n1',
            path: ['client', 'lb', 'n1'],
            color: 'traffic',
            summary: '雲端負載平衡器將外部 80 埠轉至節點 30080 埠',
            apiEndpoint: 'Service type: LoadBalancer',
            kubectlCmd: 'kubectl get svc public-web',
            ...mYaml('LoadBalancer Service', ['kind: Service', 'spec:', '  type: LoadBalancer', '  externalTrafficPolicy: Local', '  ports:', '    - port: 80', '      targetPort: 8080', '      nodePort: 30080'], 'externalTrafficPolicy: Local 可保留真實客戶端 IP 且減少跨節點一跳'),
          },
        ],
      },
      {
        id: 'np-lb-2',
        title: '2. externalTrafficPolicy: Cluster vs Local 的關鍵差異',
        description:
          '預設 Cluster 模式會做 SNAT 並可能把封包跨節點轉給別台 Node 的 Pod（隱藏真實用戶 IP）；設為 Local 時，沒有該 Pod 的節點會回絕健康檢查，確保只進有本機 Pod 的節點，完整保留真實來源 IP！',
        keyPoints: [{ label: '真實來源 IP', value: '需要真實 Client IP 時設定 externalTrafficPolicy: Local' }],
        messages: [
          {
            id: 'nplb-m2',
            name: 'Forward to Target Pod :8080',
            timestamp: '0.012s',
            fromNode: 'n1',
            toNode: 'pod',
            path: ['n1', 'pod'],
            color: 'api',
            summary: '經 kube-proxy 導向最終業務容器連接埠 8080',
            apiEndpoint: 'kube-proxy NodePort → Pod',
            kubectlCmd: 'kubectl describe svc public-web',
            ...mYaml('Traffic Policy Comparison', ['Cluster: 多一跳可能且會 SNAT 遺失 Client IP', 'Local: 僅本地收流量，保留 Client IP，無額外跳轉延遲'], 'Ingress Controller 強烈建議搭配 Local'),
          },
        ],
      },
    ],
    overview: {
      summary:
        '理解 ClusterIP、NodePort 與 LoadBalancer 三者之間的層層包含關係，以及 externalTrafficPolicy 對跨節點跳轉延遲與來源 IP 保留（SNAT）的影響，是排查外部無法連入叢集的關鍵。',
      layer: 'Networking 外部曝露機制',
      apiGroup: 'core/v1 (Service)',
      keyComponents: ['NodePort (30000-32767)', 'Cloud LoadBalancer', 'MetalLB', 'externalTrafficPolicy'],
      bestPractices: ['通常只需為 Ingress Controller 開一個 LoadBalancer Service，其餘微服務維持 ClusterIP 即可'],
      docsLinks: [{ title: 'Publishing Services (ServiceTypes)', url: 'https://kubernetes.io/docs/concepts/services-networking/service/#publishing-services-service-types' }],
    },
  },
];
