import type { BitcoinLessonDef } from '../../types/protocol';

export const BITCOIN_LESSONS: BitcoinLessonDef[] = [
  {
    id: 1,
    slug: 'follow-a-payment',
    unit: '單元一：密碼學與帳本基礎',
    title: '01 跟隨一筆比特幣付款',
    subtitle: '從手機錢包按下發送到全球節點與礦工確認的完整旅程',
    duration: '6 分鐘',
    objectives: [
      '理解去中心化轉帳不經過銀行總帳，而是透過 P2P 節點廣播',
      '區分未確認交易（Mempool）與已上鏈確認（Block）的差異',
    ],
    sections: [
      {
        heading: '沒有中央銀行的轉帳',
        body: '當 Alice 在手機錢包付款給 Bob 時，手機並沒有向銀行發送扣款請求，而是組裝一筆包含「花費哪筆舊餘額（Input）」與「要給誰多少（Output）」的交易，用自己的私鑰簽章後廣播給相鄰的比特幣全節點。',
      },
      {
        heading: '從 Mempool 到區塊鏈',
        body: '每個全節點收到交易後，會獨立檢查簽章合法性與餘額是否足夠，通過驗證後放進各自的記憶體池（Mempool）。礦工從 Mempool 挑選高費率交易打包進新區塊，經過工作量證明（PoW）挖出區塊後向全球廣播，Alice 的付款便正式寫入不可竄改的歷史。',
        highlight: '點對點廣播 → 全節點驗證進入 Mempool → 礦工打包挖礦 → 區塊確認完成結算。',
      },
    ],
    simulatorId: 'payment-flow',
    simulatorTitle: '互動模擬：追蹤一筆 0.25 BTC 付款的生命週期',
    simulatorHint: '依序點擊步驟按鈕，觀察交易如何簽章、進入全節點 Mempool 並寫入新區塊。',
    quiz: [
      {
        question: '誰有權力把一筆合法的比特幣交易「拒絕或沒收」不讓它進入網路？',
        options: ['比特幣基金會管理員', '只要願付手續費並通過節點共識規則驗證，沒有單一機構能審查封鎖', '發卡銀行'],
        correctIndex: 1,
        explanation: '比特幣是無須許可（Permissionless）的去中心化網路，任何節點與礦工都獨立驗證交易規則。',
      },
      {
        question: '交易廣播後但還沒被礦工打包進區塊之前，它位於哪裡？',
        options: ['各全節點的 Mempool（記憶體池）', '創世區塊', '冷錢包離線空間'],
        correctIndex: 0,
        explanation: 'Mempool 暫存尚未被納入區塊的合法未確認交易。',
      },
    ],
  },
  {
    id: 2,
    slug: 'hash-fingerprints',
    unit: '單元一：密碼學與帳本基礎',
    title: '02 資料的雜湊指紋',
    subtitle: 'SHA-256 單向雜湊與雪崩效應（Avalanche Effect）',
    duration: '5 分鐘',
    objectives: [
      '體會任何長度的資料都能產生固定 256-bit（64 個十六進位字元）指紋',
      '觀察只修改 1 個字元時輸出的劇烈雪崩變化',
    ],
    sections: [
      {
        heading: '不可逆的數位指紋',
        body: '比特幣在區塊鏈連結、地址生成與工作量證明中大量採用 SHA-256 雜湊演算法。不論輸入是一句話還是一部 4K 電影，SHA-256 都會在微秒內算出固定 32 Bytes（64 位十六進位字元）的唯一摘要，且無法從輸出反推出原始輸入。',
      },
      {
        heading: '雪崩效應與抗碰撞',
        body: '只要輸入改變哪怕 1 個位元（例如把金額 100 改成 101），輸出的 SHA-256 結果就會有約一半的位元同時翻轉，完全看不出關聯性。這使任何微小的資料竄改都無所遁形。',
        highlight: '確定性（Deterministic）＋ 單向性（One-way）＋ 雪崩效應 ＝ 區塊鏈防竄改基石。',
      },
    ],
    simulatorId: 'sha256-hash',
    simulatorTitle: '即時 SHA-256 實驗室（瀏覽器 WebCrypto 真實計算）',
    simulatorHint: '試著修改下方文字哪怕一個標點符號，觀察上方真實 SHA-256 雜湊值的雪崩變化。',
    quiz: [
      {
        question: '把輸入資料從 10 bytes 放大到 10 MB，SHA-256 的輸出長度會如何變化？',
        options: ['變長為 10 MB', '維持固定 256 bits（64 個十六進位字元）', '變成 512 bits'],
        correctIndex: 1,
        explanation: 'SHA-256 永遠輸出固定 256-bit（32 bytes）摘要。',
      },
      {
        question: '能否透過將 SHA-256 結果「解密」還原出原始輸入文字？',
        options: ['可以，只要有公鑰', '不可以，雜湊是不可逆的單向壓縮函數', '只有在區塊滿載時可以'],
        correctIndex: 1,
        explanation: '雜湊不是加密，它將任意長度訊息不可逆地壓縮成固定摘要。',
      },
    ],
  },
  {
    id: 3,
    slug: 'chaining-blocks',
    unit: '單元一：密碼學與帳本基礎',
    title: '03 把區塊連成歷史',
    subtitle: 'PrevHash 指標如何將所有區塊鎖成一條不可逆的時間鏈',
    duration: '6 分鐘',
    objectives: [
      '理解每個區塊頭都必須包含前一個區塊的雜湊值（Previous Block Hash）',
      '親手測試竄改早期區塊時為何會引發連鎖失效',
    ],
    sections: [
      {
        heading: '牽一髮動全身的鏈結結構',
        body: '每個新區塊的 80-byte 區塊頭（Block Header）裡，都嵌入了「前一個區塊的雙重 SHA-256 雜湊值」。這就像給每一頁帳本蓋上包含上一頁指紋的鋼印。',
      },
      {
        heading: '為什麼竄改歷史極度昂貴',
        body: '假如攻擊者想偷偷修改第 100 個區塊裡的一筆交易，第 100 個區塊的雜湊就會徹底改變，進而使第 101 區塊記載的 PrevHash 失效，連帶第 102、103…直到最新區塊全部斷鏈。攻擊者必須重算後續所有區塊的工作量證明才能讓節點承認。',
        highlight: '修改過去任一筆交易 ＝ 必須重新挖出該區塊及之後所有區塊。',
      },
    ],
    simulatorId: 'chain-tamper',
    simulatorTitle: '互動實驗：區塊鏈防竄改連鎖驗證器',
    simulatorHint: '試著修改 Block #1 的交易金額，觀察 Block #1 到 Block #3 如何立刻變紅斷鏈，並按「重新挖礦修復」體驗重算代價。',
    quiz: [
      {
        question: '區塊 #500 的區塊頭中包含了什麼資料把它與區塊 #499 綁在一起？',
        options: ['區塊 #499 的所有原始交易', '區塊 #499 區塊頭的雙重 SHA-256 雜湊值 (PrevHash)', '礦工的電子郵件'],
        correctIndex: 1,
        explanation: 'PrevHash 欄位將區塊依序串接成單向歷史鏈。',
      },
      {
        question: '為什麼越舊的區塊（累積越多確認數）越難被改寫？',
        options: ['因為硬碟唯讀鎖定', '因為必須重算該區塊之後每一個區塊的 PoW 並追過誠實主鏈', '因為 2100 萬枚上限'],
        correctIndex: 1,
        explanation: '每增加一個後續區塊，攻擊者需要追趕的工作量就呈線性疊加。',
      },
    ],
  },
  {
    id: 4,
    slug: 'keys-signatures',
    unit: '單元二：所有權與交易構造',
    title: '04 金鑰、簽章與控制權',
    subtitle: 'secp256k1 橢圓曲線密碼學：從私鑰到公鑰與數位簽章',
    duration: '7 分鐘',
    objectives: [
      '掌握私鑰 (Private Key) → 公鑰 (Public Key) → 地址 (Address) 的單向推導',
      '理解 Schnorr / ECDSA 簽章如何在不洩漏私鑰的前提下證明所有權',
    ],
    sections: [
      {
        heading: 'Not Your Keys, Not Your Coins',
        body: '比特幣並不是把「檔案」存在手機裡；所有的餘額都寫在公開帳本上。你真正擁有的，是一個 256 位元的隨機數字——私鑰（Private Key）。透過 secp256k1 橢圓曲線乘法，私鑰可以輕鬆算出公鑰並雜湊編碼成 bc1q... / bc1p... 地址，但全世界電腦花上宇宙年齡也無法從公鑰反推私鑰。',
      },
      {
        heading: '只證明「我同意」，絕不交出私鑰',
        body: '花費比特幣時，錢包使用私鑰對「整筆交易摘要」計算數位簽章（ECDSA 或 Taproot 的 Schnorr 簽章）。全節點用交易公開的公鑰就能驗證簽章為真，同時確信交易內容沒被偷改。',
        highlight: '私鑰保密簽署 ＋ 公鑰公開驗證 ＝ 無需帳號密碼的去中心化產權。',
      },
    ],
    simulatorId: 'keys-schnorr',
    simulatorTitle: '互動模擬：私鑰 → 公鑰 → Bech32 地址與交易簽章驗證',
    simulatorHint: '點擊產生新隨機私鑰或切換訊息內容，測試簽章與公鑰驗證（竄改訊息將導致驗證失敗）。',
    quiz: [
      {
        question: '如果你的比特幣地址（公鑰雜湊）被其他人知道了，他們能花掉你的幣嗎？',
        options: ['可以，知道地址就能轉帳', '不能，只有掌握對應私鑰的人才能產生有效花費簽章', '只有在滿月時可以'],
        correctIndex: 1,
        explanation: '地址如同公開的銀行收款帳號，只能用於收款與查詢，無法用來授權支出。',
      },
      {
        question: '比特幣 Taproot 升級導入的現代化簽章演算法是什麼？',
        options: ['MD5', 'Schnorr Signatures (BIP 340)', 'RSA-1024'],
        correctIndex: 1,
        explanation: 'Schnorr 簽章具備線性聚合特性，能縮小多簽交易體積並提升隱私性。',
      },
    ],
  },
  {
    id: 5,
    slug: 'utxo-balances',
    unit: '單元二：所有權與交易構造',
    title: '05 用 UTXO 組成餘額',
    subtitle: '為什麼比特幣沒有「帳戶餘額欄位」，而是像現金鈔票一樣花費？',
    duration: '6 分鐘',
    objectives: [
      '建立 UTXO（未花費交易輸出）模型的心智圖像',
      '學會如何挑幣（Coin Selection）並計算找零（Change Output）',
    ],
    sections: [
      {
        heading: '錢包餘額其實是所有未花費零錢的總和',
        body: '不像銀行資料庫記錄「Alice = 5.0 BTC」，比特幣協定內沒有帳戶餘額欄位。你的 1.2 BTC 餘額，實際上是過去別人轉給你、你還沒花掉的數張「數位面額支票」，稱為 UTXO（Unspent Transaction Output），例如一張 0.8 BTC 與一張 0.4 BTC。',
      },
      {
        heading: '整張撕掉再找零，手續費為隱含差額',
        body: '每一張 UTXO 只能「整張一次花完」，不能只花一半。如果你想付給店家 0.5 BTC，必須把那張 0.8 BTC 的 UTXO 當成 Input 投入交易，產生兩個 Output：0.5 BTC 給店家、0.2998 BTC 找零回到你自己錢包的新地址，沒被 Output 分走的那 0.0002 BTC 就自動成為礦工手續費！',
        highlight: '礦工手續費 ＝ Σ(Inputs) − Σ(Outputs)，寫錯忘記找零會整筆送給礦工！',
      },
    ],
    simulatorId: 'utxo-builder',
    simulatorTitle: '互動實驗：UTXO 挑幣與找零計算器',
    simulatorHint: '勾選錢包裡不同的 UTXO 面額，設定付款金額與礦工費，觀察找零輸出如何自動組裝。',
    quiz: [
      {
        question: '一筆交易的 Input 總和為 1.0 BTC，兩個 Output 分別為 0.6 BTC 與 0.39 BTC，剩餘的 0.01 BTC 去哪了？',
        options: ['退回給發送方', '自動成為打包該區塊礦工的手續費', '被系統銷毀'],
        correctIndex: 1,
        explanation: 'Input 減去 Output 的差額即為隱含交易手續費。',
      },
      {
        question: '可以把單一張 1.0 BTC 的 UTXO 只花掉 0.2 BTC、原封不動留 0.8 BTC 在原 UTXO 裡嗎？',
        options: ['可以，直接扣款', '不行，必須整張花費並在 Output 建立 0.8 BTC 的找零輸出', '只有礦工可以'],
        correctIndex: 1,
        explanation: 'UTXO 具有不可分割性，只能作為整體被花掉並產出新 UTXO。',
      },
    ],
  },
  {
    id: 6,
    slug: 'assemble-transaction',
    unit: '單元二：所有權與交易構造',
    title: '06 組裝一筆付款',
    subtitle: '解剖比特幣交易的 Version、Inputs、Outputs、Witness 與 Locktime',
    duration: '6 分鐘',
    objectives: [
      '看懂原始交易十六進位結構與各欄位意義',
      '了解 OutPoint (TxID + vout) 如何精確指向前筆交易輸出',
    ],
    sections: [
      {
        heading: '交易構造五大核心區段',
        body: '一筆現代 SegWit 比特幣交易依序包含：Version（版本 2）、Marker & Flag（0x00 0x01）、Inputs（每個 Input 指明前筆 TxID 與 vout 序號）、Outputs（金額 satoshi 與鎖定腳本 scriptPubKey）、Witness（解鎖簽章與公鑰），以及 nLockTime（最早可上鏈時間或區塊高度）。',
      },
      {
        heading: '腳本鎖與解鎖（ScriptPubKey & Witness）',
        body: '每個 Output 都附帶一段小程式（例如 OP_0 <20-byte-keyhash>），規定「誰能證明自己是這筆錢的主人」。當你花費它時，Input 必須提供對應的 Witness 簽章資料，全節點執行腳本回傳 True 才放行。',
        highlight: '聰（satoshi）是協議內部記帳單位：1 BTC = 100,000,000 satoshis。',
      },
    ],
    simulatorId: 'tx-anatomy',
    simulatorTitle: '互動解剖台：點選探索 Raw Transaction 各欄位',
    simulatorHint: '切換不同交易區段（Inputs / Outputs / Witness / LockTime），查看位元結構與腳本解鎖過程。',
    quiz: [
      {
        question: 'Input 裡的 OutPoint 是用哪兩個資訊唯一鎖定要花費的 UTXO？',
        options: ['發送人姓名與日期', '前筆交易的 TxID 與輸出索引號 (vout)', '區塊難度與 Nonce'],
        correctIndex: 1,
        explanation: 'TxID + vout 唯一指定帳本上某筆交易的第幾個輸出。',
      },
      {
        question: '比特幣協議層實際記錄金額的整數單位是什麼？',
        options: ['浮點數 BTC', '整數 Satoshi（10⁻⁸ BTC）', 'Wei'],
        correctIndex: 1,
        explanation: '使用整數 satoshi 可完全避免浮點數精度誤差。',
      },
    ],
  },
  {
    id: 7,
    slug: 'segwit-taproot',
    unit: '單元二：所有權與交易構造',
    title: '07 今日的 SegWit 與 Taproot',
    subtitle: '見證隔離、vBytes 計價折扣與 Taproot 隱私多簽進化',
    duration: '7 分鐘',
    objectives: [
      '理解 SegWit 如何透過分離 Witness 修復交易延展性並用 Weight (4,000,000 WU) 擴容',
      '認識 Taproot (P2TR, bc1p...) 如何讓複雜腳本與多簽看起來像普通單簽付款',
    ],
    sections: [
      {
        heading: 'SegWit（隔離見證）與 vByte 費率折扣',
        body: '2017 年啟用的 SegWit 將簽章資料移出基礎交易結構放進獨立的 Witness 區段，使簽章不再影響 TxID（徹底修好閃電網路前置條件），並定義 Weight = BaseBytes × 4 + WitnessBytes × 1。計算手續費的虛擬大小 vBytes = Weight / 4，因此 Witness 位元組享有高達 75% 的手續費折扣！',
      },
      {
        heading: 'Taproot (BIP 340/341/342)：MAST 與 Key-Path 隱私',
        body: '2021 年啟動的 Taproot (bc1p...) 結合 Schnorr 簽章與 MAST（Merklized Abstract Syntax Tree）。無論背後是 3-of-5 多簽還是閃電網路通道合約，只要各方達成共識，只需走 Key-Path 送出單一 64-byte Schnorr 簽章，外觀上與最普通的個人轉帳完全一致，既省手續費又保護商業隱私。',
        highlight: 'Legacy (1...) → SegWit (bc1q...) → Taproot (bc1p...)：更省費、更安全、更隱私。',
      },
    ],
    simulatorId: 'segwit-taproot',
    simulatorTitle: '互動比較器：Legacy vs SegWit vs Taproot Weight 與手續費',
    simulatorHint: '切換地址格式與多簽人數（例如 2-of-3），即時比較所需 vBytes 與手續費差異。',
    quiz: [
      {
        question: '在 SegWit Weight 計算公式中，Witness（見證簽章）位元組的權重是多少？',
        options: ['4 Weight Units (WU)', '1 Weight Unit (WU)（相當於 75% 空間折扣）', '10 Weight Units'],
        correctIndex: 1,
        explanation: '非見證基礎資料乘 4，見證資料乘 1，區塊上限為 4,000,000 WU。',
      },
      {
        question: '使用 Taproot Key-Path 花費一個 3-of-3 多簽資金時，鏈上看起來會有幾個簽章？',
        options: ['3 個簽章', '1 個聚合後的 Schnorr 簽章（與普通單簽轉帳無法區分）', '0 個簽章'],
        correctIndex: 1,
        explanation: 'MuSig2 / Schnorr 聚合讓多簽在鏈上只佔單一簽章空間。',
      },
    ],
  },
  {
    id: 8,
    slug: 'relay-policy-mempool',
    unit: '單元三：交易傳播與費率市場',
    title: '08 轉發、策略與本地記憶池',
    subtitle: '共識規則 vs 本地轉發策略（Standardness Policy）與各節點 Mempool 差異',
    duration: '6 分鐘',
    objectives: [
      '區分全球一致的共識規則（Consensus）與各節點可自訂的轉發策略（Policy）',
      '理解為何不同全節點看到的 Mempool 並不完全相同',
    ],
    sections: [
      {
        heading: '為什麼沒有「唯一的全球 Mempool」？',
        body: '因為網路傳播有延遲，且每台全節點可自行設定記憶體上限（預設 300 MB）與最低轉發費率（minrelaytxfee，預設 1 sat/vB）。當網路擁塞時，節點會自動驅逐費率最低的交易，所以你的節點與礦池節點看到的 Mempool 內容可能略有差異。',
      },
      {
        heading: '共識規則 vs 轉發策略',
        body: '共識規則是鋼鐵底線（不能印出超過 2100 萬枚、不能花費不存在的 UTXO），違反者整個區塊都會被網路拒收；轉發策略則是節點的自我保護過濾網（例如拒收低於 546 sats 的粉塵交易 Dust Limit，防止 DoS 塞爆記憶體）。',
        highlight: '未上鏈前，交易存在於數萬個各自獨立驗證、互傳的本地 Mempool 之中。',
      },
    ],
    simulatorId: 'mempool-relay',
    simulatorTitle: '互動模擬：節點 Mempool 擁塞驅逐與最低費率過濾器',
    simulatorHint: '調高 Mempool 容量壓力或送入不同 sat/vB 費率的交易，觀察節點如何依費率排序並驅逐低費率交易。',
    quiz: [
      {
        question: '當網路塞車導致節點 Mempool 達到 300 MB 上限時，會發生什麼事？',
        options: ['整個比特幣停止出塊', '節點自動清除費率最低的未確認交易以騰出空間', '礦工提高通膨獎勵'],
        correctIndex: 1,
        explanation: '被驅逐的交易資金並不會消失，只要條件滿足仍可重新廣播或加費重發。',
      },
      {
        question: '為什麼節點預設拒絕轉發低於塵埃門檻（Dust Limit）的小額輸出？',
        options: ['因為不合法', '防止攻擊者用大量極小碎幣塞爆全節點 UTXO 集與 Mempool', '因為礦工不喜歡偶數'],
        correctIndex: 1,
        explanation: 'Dust Limit 是防止狀態膨脹的轉發策略。',
      },
    ],
  },
  {
    id: 9,
    slug: 'fees-rbf-cpfp',
    unit: '單元三：交易傳播與費率市場',
    title: '09 手續費、RBF 與 CPFP',
    subtitle: '轉帳手續費給太低卡在半路怎麼辦？兩大交易加速救星',
    duration: '7 分鐘',
    objectives: [
      '掌握費率指標 sat/vB 的計算方式（與轉帳金額多寡無關）',
      '學會發送方用 RBF（Replace-by-Fee）與收款方用 CPFP（Child-Pays-for-Parent）加速確認',
    ],
    sections: [
      {
        heading: '區塊空間按體積計價，不按金額抽成',
        body: '轉帳 10 億美元和轉帳 10 美元，只要交易佔用的空間同樣是 140 vBytes，付出的礦工手續費就完全一樣！礦工依「每虛擬位元組聰數（sat/vB）」由高到低挑選交易塞進約 1–4 MB 的區塊空間。',
      },
      {
        heading: 'RBF 與 CPFP 實戰提速',
        body: '1. **RBF（發送方加速）**：設定 nSequence < 0xfffffffd 啟用 BIP 125，重新發送一筆花費相同 Input 但提高手續費的新交易覆蓋舊交易。\n2. **CPFP（收款方也能加速）**：若你是收款方急著確認，可以直接把這筆還沒確認的找零/收款 UTXO 當成「子交易」花掉並附上超高費率；礦工為了賺子交易的高額手續費，必須連同「父交易」一起打包上鏈！',
        highlight: '發送方用 RBF 替換；收款方用 CPFP 連帶拉拔（Package Fee Rate）。',
      },
    ],
    simulatorId: 'rbf-cpfp',
    simulatorTitle: '互動實驗：卡單救援模擬器（RBF 替換 vs CPFP 子拉父）',
    simulatorHint: '先送出一筆低費率 2 sat/vB 交易（卡在候選區外），再分別測試 RBF 提高費率或 CPFP 子交易拉拔上鏈！',
    quiz: [
      {
        question: '作為「收款方」，如果付款人給的手續費太低導致交易卡在 Mempool，你能使用哪種方法幫它加速？',
        options: ['RBF（花費付款人的 Input）', 'CPFP（花費自己收到的未確認輸出並附上高費率）', '向礦工寫信'],
        correctIndex: 1,
        explanation: '收款方沒有付款人的私鑰不能發 RBF，但能花自己那筆未確認 Output 執行 CPFP。',
      },
      {
        question: '決定礦工優先挑選哪筆交易打包的核心指標是什麼？',
        options: ['轉帳總金額 (BTC)', '費率密度 (sat/vB)', '發送方 IP 位置'],
        correctIndex: 1,
        explanation: '區塊空間有限，單位體積收益越高（sat/vB）的交易越先上鏈。',
      },
    ],
  },
  {
    id: 10,
    slug: 'merkle-trees',
    unit: '單元四：挖礦與區塊結構',
    title: '10 區塊中的 Merkle 樹',
    subtitle: '把數千筆交易濃縮進 32-byte Merkle Root 並實現輕量 SPV 證明',
    duration: '6 分鐘',
    objectives: [
      '理解交易列表如何兩兩配對雜湊成一棵二元 Merkle Tree',
      '親手生成與驗證只靠 O(log₂ N) 兄弟節點的 SPV 存在證明',
    ],
    sections: [
      {
        heading: '只用 32 Bytes 鎖住整座區塊的數千筆交易',
        body: '一個區塊可能裝載 3,000 筆交易，總大小上百萬位元組，但 80-byte 的區塊頭空間有限，不可能放進全部交易。因此比特幣將所有 TxID 兩兩配對做雙重 SHA-256，層層向上彙總直到頂端唯一的 32-byte 根雜湊——Merkle Root。',
      },
      {
        heading: '手機輕錢包的 SPV（簡化支付驗證）',
        body: '如果一支手機想驗證「交易 C 確實被收錄在區塊 #850000 中」，它不必下載整個 2 MB 區塊，只需向全節點索取 Merkle Proof（從 C 一路走到 Root 所需的少數幾個兄弟雜湊，例如 3,000 筆交易僅需 log₂(3000) ≈ 12 個 32-byte 雜湊！），自己重算一遍比對區塊頭裡的 Merkle Root 就大功告成。',
        highlight: '3,000 筆交易只需 384 bytes 的 Merkle 路徑即可用密碼學證明存在性！',
      },
    ],
    simulatorId: 'merkle-proof',
    simulatorTitle: '互動視覺化：Merkle Tree 與 SPV 驗證路徑高亮',
    simulatorHint: '點選任意一筆葉節點交易（Tx A–Tx D），觀察驗證它所需的最小兄弟節點路徑，或試著修改其中一筆交易看 Root 如何全部改變。',
    quiz: [
      {
        question: '一個包含 4,096 筆交易的區塊，執行 SPV 證明其中某筆交易存在時，需要幾個兄弟雜湊節點？',
        options: ['4,095 個', '12 個（log₂ 4096 = 12）', '512 個'],
        correctIndex: 1,
        explanation: '二元 Merkle Tree 的驗證證明複雜度僅為 O(log₂ N)。',
      },
      {
        question: '若該層交易數量為奇數（例如 3 筆）無法兩兩配對時，Merkle Tree 演算法如何處理？',
        options: ['丟棄最後一筆', '複製最後一個雜湊值與自己配對計算', '無法出塊'],
        correctIndex: 1,
        explanation: '當某一層節點數為奇數時，複製末尾節點湊成偶數配對計算。',
      },
    ],
  },
  {
    id: 11,
    slug: 'real-block-header-hash',
    unit: '單元四：挖礦與區塊結構',
    title: '11 計算真正的區塊頭雜湊',
    subtitle: '80-byte Block Header、Target 難度目標與真實 SHA-256 PoW 挖礦',
    duration: '8 分鐘',
    objectives: [
      '認識 80-byte 區塊頭的六個欄位：Version, PrevHash, MerkleRoot, Time, Bits, Nonce',
      '用瀏覽器實際窮舉 Nonce 找出符合前導零難度目標的合法區塊雜湊',
    ],
    sections: [
      {
        heading: '工作量證明（Proof-of-Work）究竟在算什麼？',
        body: '礦工並不是在「解微積分難題」，而是在進行高速樂透抽獎！他們組好 80 bytes 的區塊頭，不斷將其中的 32-bit Nonce 從 0 開始往上遞增（滿了就改時間戳或 Coinbase ExtraNonce 更新 Merkle Root），一遍又一遍執行雙重 SHA-256，直到算出來的 256-bit 雜湊數值「小於全網目標門檻 Target」（反映在十六進位開頭出現一連串的 0）。',
      },
      {
        heading: '每 2016 個區塊自動校準 10 分鐘節奏',
        body: '全網算力暴增時，出塊會變快；因此每經過 2,016 個區塊（約兩週），所有節點會根據過去耗時自動調低或調高 Target（nBits），把平均出塊間隔穩穩拉回 10 分鐘。',
        highlight: '找答案極難（需窮舉兆億次雜湊），但全網節點驗證只需算 1 次 SHA-256（微秒完成）！',
      },
    ],
    simulatorId: 'pow-miner',
    simulatorTitle: '真實挖礦機實驗室（瀏覽器 WebCrypto 實時計算 SHA-256）',
    simulatorHint: '選擇前導零難度（如 2 個零或 3 個零），點擊「開始挖礦」觀察 Nonce 高速遞增直到挖出真實合法區塊雜湊！',
    quiz: [
      {
        question: '一個比特幣區塊頭（Block Header）的總長度固定是多少位元組？',
        options: ['80 Bytes', '1,024 Bytes', '4 MB'],
        correctIndex: 0,
        explanation: '80 Bytes = Version(4) + PrevHash(32) + MerkleRoot(32) + Time(4) + Bits(4) + Nonce(4)。',
      },
      {
        question: '當全網礦機算力在兩週內翻倍時，比特幣協議會如何維持約 10 分鐘出塊？',
        options: ['把 Nonce 加長', '每 2016 個區塊依時間比例自動調高難度（縮小 Target 門檻）', '限制礦工數量'],
        correctIndex: 1,
        explanation: '難度調整演算法（Difficulty Adjustment）是維持穩定發行速度的自動調速器。',
      },
    ],
  },
  {
    id: 12,
    slug: 'mining-pools-shares',
    unit: '單元四：挖礦與區塊結構',
    title: '12 礦池與 share',
    subtitle: '為什麼獨立礦工不單幹？用低難度 Share 證明算力貢獻並按勞分潤',
    duration: '6 分鐘',
    objectives: [
      '理解單機挖礦變異數過大的困境與礦池平滑收益的機制',
      '區分低難度的「Share」與真正滿足全網難度的「Block」',
    ],
    sections: [
      {
        heading: '從幾年抽中一次頭獎變成每天穩定領薪',
        body: '一台現代 ASIC 礦機雖然每秒能算 200 TH/s，但在全網算力面前可能要平均挖 5 年才會中一個完整區塊。為了獲得穩定現金流，成千上萬礦工加入礦池（Mining Pool）合作挖礦，把 Coinbase 獎勵地址設為礦池，再依貢獻比例拆分收益。',
      },
      {
        heading: '怎麼證明礦工真的有認真算，沒在摸魚？',
        body: '礦池會發給礦工一個「難度低很多」的門檻（例如開頭只需要 8 個零而不是 19 個零）。每當礦工算出滿足這個較低門檻的雜湊值就稱為一個有效 Share 提交給礦池記帳；如果某天這顆 Share 運氣好同時也滿足了全網難度，礦池就廣播該區塊領取 3.125 BTC＋手續費並按 Share 數分配給大家（PPS / PPLNS）。',
        highlight: 'Share 是「工作量收據」，證明機率上有多少比例的機會撞中真正大獎。',
      },
    ],
    simulatorId: 'pool-shares',
    simulatorTitle: '互動模擬：礦池 Share 難度門檻與收益分配機',
    simulatorHint: '調整三台礦工的算力分配並執行模擬回合，觀察低難度 Share 的產出頻率與全網大獎觸發分配。',
    quiz: [
      {
        question: '礦工提交給礦池的「Share」究竟是什麼？',
        options: ['一段廣告流量', '滿足礦池設定較低難度門檻的有效區塊頭雜湊，用來證明實際算力貢獻', '礦池股票憑證'],
        correctIndex: 1,
        explanation: '低難度 Share 在統計上與算力成正比，且無法偽造。',
      },
      {
        question: '加入礦池的主要目的是什麼？',
        options: ['提高全網出塊總數', '大幅降低收益波動（變異數），獲得穩定每日分潤', '免費獲得電力'],
        correctIndex: 1,
        explanation: '礦池本質上是算力合作社與收益風險平攤機制。',
      },
    ],
  },
  {
    id: 13,
    slug: 'stratum-v2',
    unit: '單元四：挖礦與區塊結構',
    title: '13 Stratum V2 與任務宣告',
    subtitle: '告別明文 JSON 與礦池壟斷選交易：加密且下放區塊組裝權的新一代協定',
    duration: '6 分鐘',
    objectives: [
      '比較 Stratum V1（明文 JSON-RPC）與 Stratum V2（二進位加密協定）的差別',
      '理解 Job Declaration Protocol 如何讓個別礦工自行挑選 Mempool 交易避免礦池審查',
    ],
    sections: [
      {
        heading: 'Stratum V1 的兩大隱憂',
        body: '使用超過十年的 Stratum V1 採用明文 JSON 傳輸，不僅容易被 ISP 或中間人劫持算力（偷換報酬目標），更重要的是由少數大礦池統一決定區塊裡要放哪些交易，讓礦工淪為純粹算雜湊的工具，形成潛在的交易審查集中化風險。',
      },
      {
        heading: 'Stratum V2 的加密與算力去中心化',
        body: 'Stratum V2 改採高效精簡的二進位編碼並強制使用 Noise Protocol 端到端加密（防算力劫持），同時新增 **Job Declaration Protocol**：個別礦工可運行自己的比特幣全節點，自行挑選交易組裝區塊範本（Block Template）並宣告給礦池，大幅削弱單一礦池審查交易的能力。',
        highlight: '加密防劫持 ＋ 礦工自主挑選交易 ＝ 更去中心化的挖礦生態。',
      },
    ],
    simulatorId: 'stratum-v2',
    simulatorTitle: '互動對照：Stratum V1 (礦池選交易) vs Stratum V2 (礦工自主宣告)',
    simulatorHint: '切換協定版本並點擊「模擬審查情境」，體驗為何 Stratum V2 Job Declaration 能抵抗單一礦池過濾特定交易。',
    quiz: [
      {
        question: 'Stratum V2 相較於 V1 最具戰略意義的去中心化改良是什麼？',
        options: ['改用 HTTP 網頁介面', '透過 Job Declaration 讓礦工能自行運行節點並決定區塊內打包哪些交易', '取消工作量證明'],
        correctIndex: 1,
        explanation: '將選取交易權交還給廣大礦工，分散了少數礦池的交易審查風險。',
      },
      {
        question: 'Stratum V2 使用什麼機制保護礦場與礦池之間的通訊免於算力劫持？',
        options: ['不保護，維持明文', 'Noise Protocol 端到端認證加密與精簡二進位訊框', 'FTP 密碼'],
        correctIndex: 1,
        explanation: 'Noise Protocol 加密並驗證礦池身分，同時降低高達數倍的頻寬浪費。',
      },
    ],
  },
  {
    id: 14,
    slug: 'subsidy-fees-maturity',
    unit: '單元五：貨幣發行與共識安全',
    title: '14 補貼、手續費與成熟期',
    subtitle: 'Coinbase 交易、每 21 萬區塊減半曲線與 100 個區塊的成熟鎖定期',
    duration: '6 分鐘',
    objectives: [
      '掌握每 210,000 個區塊減半一次的發行公式（50 → 25 → 12.5 → 6.25 → 3.125 BTC）',
      '理解為何新挖出的 Coinbase 獎勵必須等待 100 個區塊成熟（Maturity）才能花費',
    ],
    sections: [
      {
        heading: '可預測的通膨減半曲線與 2100 萬上限',
        body: '每個區塊的第一筆交易永遠是特別的 Coinbase 交易（沒有前筆 Input），用來鑄造新幣作為區塊補貼（Block Subsidy）並收取該區塊內所有交易的手續費。初始補貼為 50 BTC，每 210,000 個區塊（約 4 年）精確減半一次，目前第 4 次減半後為 3.125 BTC，總發行量在無窮級數收斂下永遠不超過 2,100 萬枚。',
      },
      {
        heading: '為什麼 Coinbase 獎勵要等 100 個確認才能花？',
        body: '由於可能發生短期鏈重組（孤塊 Orphans），若礦工馬上把剛挖出的新幣花掉轉給別人，一旦該區塊成為孤塊消失，所有下游消費交易也會全部憑空作廢造成混亂。因此共識規定：新挖出的 Coinbase 輸出必須經過 100 個後續區塊（約 16.7 小時）才能被花費。',
        highlight: 'Coinbase Maturity = 100 Blocks；未來礦工收入將從區塊補貼逐步過渡至手續費市場。',
      },
    ],
    simulatorId: 'subsidy-halving',
    simulatorTitle: '互動模擬：比特幣減半時期瀏覽器與區塊獎勵計算機',
    simulatorHint: '拖動區塊高度滑桿橫跨第 0 紀元到第 8 紀元，觀察區塊補貼減半與累積供給逼近 2,100 萬 BTC 的過程。',
    quiz: [
      {
        question: '比特幣 2024 年第四次減半之後，每個新區塊的區塊補貼（不含手續費）是多少？',
        options: ['6.25 BTC', '3.125 BTC', '1.5625 BTC'],
        correctIndex: 1,
        explanation: '50 → 25 → 12.5 → 6.25 → 3.125 BTC。',
      },
      {
        question: '礦工剛挖出的 Coinbase 區塊獎勵，至少要經過幾個後續區塊確認後才能轉帳花掉？',
        options: ['6 個區塊', '100 個區塊', '2016 個區塊'],
        correctIndex: 1,
        explanation: '100-block maturity rule 防止孤塊重組牽連大量下游已花費交易。',
      },
    ],
  },
  {
    id: 15,
    slug: 'validation-forks-chainwork',
    unit: '單元五：貨幣發行與共識安全',
    title: '15 驗證、分支與累計工作量',
    subtitle: '為什麼不是「區塊數量最多」的鏈就贏，而是「累計工作量最大」的鏈勝出？',
    duration: '7 分鐘',
    objectives: [
      '區分「最長鏈（數量）」與「最重鏈（累計工作量 Chainwork）」的差異',
      '模擬兩位礦工幾乎同時出塊產生暫時分叉，並隨下一塊出塊自動收斂重組（Reorg）',
    ],
    sections: [
      {
        heading: '暫時分叉是分散式網路的自然現象',
        body: '因為光速與網路傳播延遲，紐約和東京的礦工可能在同一秒各自挖出合法的區塊 #850100A 與 #850100B。附近節點會暫時各自認同先收到的那一條分支，系統短暫出現分叉。',
      },
      {
        heading: '累計工作量最高規則（Most Accumulated Chainwork）',
        body: '當下一位礦工在 #850100B 之上成功挖出 #850101B 時，B 分支的累計工作量（Chainwork）瞬間超越 A 分支！全網節點偵測後會執行區塊鏈重組（Reorg），切換到 B 主鏈，而原本 A 裡的交易（若 B 沒收錄）則安全退回 Mempool 重新排隊，不會憑空遺失。',
        highlight: '只計算通過完整共識規則驗證、且累計難度總和最大的鏈才是唯一真相。',
      },
    ],
    simulatorId: 'chain-reorg',
    simulatorTitle: '互動模擬：分叉產生與累計工作量（Chainwork）自動重組',
    simulatorHint: '在分叉節點上點擊「在分支 A 挖出下一塊」或「在分支 B 挖出下一塊」，觀察節點如何依累計工作量切換主鏈。',
    quiz: [
      {
        question: '如果攻擊者自己私下狂挖一條低難度的 1,000 個假區塊分支，主網節點會切換過去嗎？',
        options: ['會，因為區塊數量比較多', '不會，節點比較的是合法區塊的「累計工作量總和」且要求符合難度調整共識', '會，只要速度夠快'],
        correctIndex: 1,
        explanation: '必須同時通過全部共識驗證（包含正確難度與有效簽章）且累計工作量最大。',
      },
      {
        question: '發生 1-block 鏈重組（Reorg）時，被拋棄的孤塊裡的合法交易會怎樣？',
        options: ['永久銷毀資金', '若新主鏈還沒收錄，會安全退回全節點 Mempool 等待下次打包', '變成比特幣現金'],
        correctIndex: 1,
        explanation: '交易本身仍然簽章有效，會重新回到 Mempool 等待確認。',
      },
    ],
  },
  {
    id: 16,
    slug: 'confirmations-double-spend',
    unit: '單元五：貨幣發行與共識安全',
    title: '16 確認數與雙重花費',
    subtitle: '為什麼交易所與大額收款通常要求等待 3 到 6 個確認？',
    duration: '6 分鐘',
    objectives: [
      '理解 0-confirmation 交易為何仍有被替代或雙花的風險',
      '透過機率計算體驗算力佔比與確認數 k 對雙花成功率的指數級衰減影響',
    ],
    sections: [
      {
        heading: '什麼是雙重花費（Double Spend）攻擊？',
        body: '在數位世界複製資料很容易，如何確保同一筆 1 BTC 不能既付給車商又偷偷轉回自己另一個錢包？比特幣的解法就是「時間與工作量證明疊加的共識順序」。',
      },
      {
        heading: '為什麼「6 個確認」成為黃金標準？',
        body: '中本聰在白皮書中算過：就算攻擊者掌握全網 10% 算力想秘密挖出一條私鏈推翻已確認交易，在 1 個確認時還有機會拼運氣，但隨著確認數 k 增加（經過 6 個區塊約 1 小時），成功追平並超越誠實主鏈的機率已經跌破 0.1%；若是面對佔比 30% 的算力，6 個確認後成功率也大幅下降（當然最保險的是永遠別讓單一實體接近 51% 算力）。',
        highlight: '確認數越多 ＝ 逆轉該筆交易必須重做與追趕的電力成本呈指數上升。',
      },
    ],
    simulatorId: 'double-spend',
    simulatorTitle: '互動機率計算機：攻擊者算力 % 與確認數 (k) 雙花成功率模擬',
    simulatorHint: '調整攻擊者算力比例（例如 10% vs 30% vs 45%）與商家等待的確認數（0 到 10），觀察中本聰雙花機率驟降曲線。',
    quiz: [
      {
        question: '所謂「已達 3 個確認（3 Confirmations）」是什麼意思？',
        options: ['已經有 3 位客服核准', '包含該交易的區塊上鏈後，後面又接續挖出了 2 個新區塊（共 3 層）', '支付了 3 倍手續費'],
        correctIndex: 1,
        explanation: '收錄該筆交易的區塊本身算第 1 個確認，每多一個後續區塊確認數 +1。',
      },
      {
        question: '當商家接受「0 確認（還沒上鏈）」就立刻出貨高價商品時，面臨什麼風險？',
        options: ['完全沒風險', '付款人可能同時用 RBF 或雙花把同一筆 UTXO 高費率轉回給自己', '網路線會燒壞'],
        correctIndex: 1,
        explanation: '在寫入區塊之前，Mempool 裡兩筆衝突的交易仍處於競爭狀態。',
      },
    ],
  },
  {
    id: 17,
    slug: 'exchange-two-ledgers',
    unit: '單元六：生態架構與實戰綜合',
    title: '17 交易所的兩套帳本',
    subtitle: '鏈上公開帳本 vs 中心化交易所內部 SQL 資料庫',
    duration: '6 分鐘',
    objectives: [
      '分清楚「在交易所買幣（內部資料庫數字）」與「提領到自我託管錢包（鏈上 UTXO）」的本質差異',
      '了解熱錢包、冷錢包歸集（Consolidation）與批次提領（Batching）運作原理',
    ],
    sections: [
      {
        heading: '為什麼在交易所撮合成交 0.01 秒完成，也不必付鏈上手續費？',
        body: '因為當你把 BTC 儲值進中心化交易所後，這筆幣在比特幣主網上就已經進入交易所控制的錢包地址。你在交易所掛單買賣時，比特幣區塊鏈完全不會有任何紀錄，變動的只是交易所內部 MySQL/PostgreSQL 資料庫裡的「欠條餘額」。',
      },
      {
        heading: '提領批次處理（Batching）與自我託管',
        body: '只有當你按下「提領（Withdraw）」到自己的硬體冷錢包或手機錢包時，交易所的熱錢包才會把成百上千位用戶的提領請求合併打包成一筆具有數十個 Output 的真實鏈上交易（大幅攤提手續費），讓你重新掌握私鑰與真實 UTXO。',
        highlight: '交易所帳號 ＝ 中心化欠條帳本；自我託管私鑰 ＝ 鏈上真實所有權。',
      },
    ],
    simulatorId: 'exchange-ledgers',
    simulatorTitle: '互動對照儀表板：交易所內部帳本 vs 比特幣主網帳本',
    simulatorHint: '在下方模擬「內部撮合買賣」與「批次提領到個人錢包」，觀察兩套帳本何時同步、何時互不相干。',
    quiz: [
      {
        question: '在中心化交易所內把 BTC 賣成 USDT 的過程，會在比特幣區塊鏈上產生幾筆交易？',
        options: ['1 筆', '0 筆（純粹修改交易所內部 SQL 資料庫餘額）', '2 筆'],
        correctIndex: 1,
        explanation: '交易所內部撮合完全發生在鏈下（Off-chain）的資料庫裡。',
      },
      {
        question: '為什麼交易所提領你的 BTC 時，你常在區塊瀏覽器看到同一筆交易同時打款給 30 個陌生地址？',
        options: ['駭客入侵', '交易所使用 Transaction Batching 將多位用戶的提領合併在一筆交易以節省手續費', '系統出錯重複轉帳'],
        correctIndex: 1,
        explanation: '批次合併多個 Output 可共攤交易基礎欄位，省下超過 70% 的手續費。',
      },
    ],
  },
  {
    id: 18,
    slug: 'complete-payment-lab',
    unit: '單元六：生態架構與實戰綜合',
    title: '18 完成整筆付款實驗',
    subtitle: '總複習實戰：從選幣、組裝簽章、設定費率、廣播 Mempool 到挖礦確認 6 層',
    duration: '8 分鐘',
    objectives: [
      '親手走過一筆真實比特幣付款的端到端工程流程',
      '將前 17 堂的密碼學、UTXO、手續費與 PoW 知識串聯為完整系統認知',
    ],
    sections: [
      {
        heading: '把 17 堂課拼成完整的運作圖景',
        body: '現在你已經具備所有核心拼圖：當一筆付款發起時，錢包先從你的 UTXO 挑幣並精算找零與 sat/vB 費率，以 secp256k1 私鑰簽出 Witness，廣播至去中心化 P2P 節點進入 Mempool；接著 Stratum V2 礦工將它放進 Merkle Tree 算出 Merkle Root 塞入 80-byte 區塊頭，透過不斷遞增 Nonce 找出小於 Target 的雙重 SHA-256 雜湊；區塊連上 PrevHash 並累積多個確認，正式成為人類史上最堅固的公開帳本紀錄。',
      },
    ],
    simulatorId: 'capstone-payment',
    simulatorTitle: '第 18 課綜合實戰沙盒：端到端發送並挖出你的付款交易',
    simulatorHint: '依序完成 4 個實戰關卡：① 挑選 UTXO 與費率 → ② 私鑰簽章 → ③ 寫入 Merkle Root 並真實 SHA-256 挖礦 → ④ 累積區塊確認！',
    quiz: [
      {
        question: '以下哪個流程順序最正確描述一筆比特幣主網付款的誕生？',
        options: [
          '礦工挖礦 → 銀行核准 → 私鑰簽章',
          '挑選 UTXO 與計算找零費率 → 私鑰產生 Witness 簽章 → 廣播進 Mempool → 礦工打包進 Merkle Tree 並算出 PoW 區塊頭',
          '產生 Merkle Root → 下載區塊鏈 → 詢問 DNS',
        ],
        correctIndex: 1,
        explanation: '交易先由發送方組裝簽章進入 Mempool，再由礦工打包並以 PoW 寫入區塊鏈。',
      },
      {
        question: '完成本課程後，比特幣「去信任（Trustless）」安全性的本質來自於什麼？',
        options: ['密碼學簽章驗證 + 全節點獨立驗證共識 + 工作量證明物理算力門檻', '執行長的承諾', '隱藏原始碼'],
        correctIndex: 0,
        explanation: '不需要信任任何中介者，每個全節點都可以用數學與算力自行驗證一切。',
      },
    ],
  },
];
