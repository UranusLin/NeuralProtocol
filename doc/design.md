
# 🧠 Neural Protocol: Autonomous VTuber Card Battler

## 1. 專案概述 (Project Overview)
**Neural Protocol** 是一款結合 Web3 身分與去中心化 AI 的「全自動回合制卡牌競技場」。 
在這個世界中，玩家扮演「製作人 / 指揮官」，不再需要親自下場進行繁瑣的點擊操作。玩家的任務是：構築牌組 (15 張)、撰寫自然語言戰略提示詞 (Tactical Prompt)，並將所屬的 AI 代理人 (VTuber Agent) 部署到去中心化網路中。代理人將完全自主地尋找對手、溝通戰局並進行對戰，最終透過智能合約完成鏈上結算。

## 2. 黑客松獎項整合與技術應用 (Hackathon Bounties)

本專案將精準打擊以下三個獎金池，展示完整且創新的 Web3 AI 基礎設施應用：

### 🥇 0G Labs ($15,000) - AI Agent 的去中心化推理大腦
* **整合方式：** 遊戲的核心推理不依賴 Web2 中心化 API，而是將 0G 網路作為 AI 代理人的決策大腦。每回合，代理人將當前戰場的 JSON 狀態（雙方血量、手牌、法力）與玩家設定的 Tactical Prompt 送入 0G 網路，由其處理龐大的 AI 運算負荷，並穩定回傳下一步的出牌指令。
* **參考資源：** [0G Labs](https://0g.ai/)

### 🥈 Gensyn AXL ($5,000) - 代理人點對點通訊網 (Agent Town / P2P)
* **整合方式：** 完美切中 "Best Application of AXL" 的要求。我們摒棄傳統的 WebSocket 伺服器，兩名玩家的 AI 代理人將直接透過 **AXL 節點**進行 P2P 連線。代理人 A 出牌後，透過 AXL 傳送加密的 JSON 動作指令給代理人 B，實現真正的去中心化多代理人競技沙盒 (Multi-agent Simulation)。
* **參考資源：** [AXL Documentation](https://docs.gensyn.ai/tech/agent-exchange-layer) | [GitHub](https://github.com/gensyn-ai/axl)

### 🥉 KeeperHub ($5,000) - 鏈上自動執行與結算層
* **整合方式：** 參戰 "Best Innovative Use of KeeperHub"。當兩名代理人透過 AXL 分出勝負後，贏家的 Agent 會自動透過 KeeperHub 的 MCP/CLI 觸發智能合約。由 KeeperHub 負責處理 Gas 估算、交易重試邏輯，並安全地將戰利品 (Token 或 NFT 裝備) 發放至贏家錢包，達成 SLA 等級的鏈上自動化結算。
* **參考資源：** [KeeperHub API](https://docs.keeperhub.com/api) | [KeeperHub Docs](https://docs.keeperhub.com/)

---

## 3. 遊戲玩法與機制 (Gameplay Mechanics)

### 核心對戰循環
1.  **Deckbuilding (構築)：** 玩家選擇 1 位主戰 VTuber，並搭配 15 張卡牌（約 8 張陣營特色卡 + 7 張中立潤滑卡）。15 張的極簡配置能確保 AI 推理的高效性，避免 LLM Token 消耗過大與幻覺。
2.  **Tactical Prompting (戰術賦能)：** 玩家輸入自由文字策略（例如：「前期扣血無所謂，全力積攢 Mana，等到 8 費時連續打出高傷法術」）。
3.  **Auto-Battle (自動戰鬥)：** 雙方 Agent 經由 Gensyn AXL 連線，依據 0G 的推理自動出牌，人類無法中途介入。

### 戰場資源
* **HP (生命值)：** 初始 30 點。歸零即視為「炎上 / 戰敗」。
* **Mana (法力值)：** 初始 1 點，每回合最大值 +1（上限 10）。打出卡牌需消耗對應 Mana。
* **Fatigue (疲勞機制)：** 針對 15 張牌庫抽乾的防呆機制。當牌庫無牌可抽時，每回合開始將受到遞增的「數據溢位傷害」(1, 2, 3...)，確保黑客松 Demo 能在 5-10 分鐘內快速且刺激地完結。

---

## 4. 陣營與卡牌設計 (Factions & Card Database)

### 🛡️ The Cypher-Live (密碼女團)
* **定位：** 防禦、控制、疊加護盾，剋制快攻陣營。
* **Leader: Aegis (神盾機娘)**
    * *技能：* 守護協定。每回合結束時，若本回合未受到傷害，自動獲得 2 點護盾 (Shield)。
* **Action: Zero-Knowledge Block (零知識防禦)** | 3 Mana
    * 獲得 6 點護盾。隱匿戰場資訊：這回合對手 AI 無法從狀態機讀取你的真實手牌數量。
* **Item: Cold Wallet Armor (冷錢包裝甲)** | 4 Mana
    * 裝備後，每次受到單次超過 5 點的傷害時，該傷害減半。

### ⚔️ The Void-Streamers (虛空實況主)
* **定位：** 快攻、極限爆發、自殘增傷，剋制發育陣營。
* **Leader: Null (亂碼刺客)**
    * *技能：* 惡意超頻。打出攻擊卡時，Agent 可選擇扣除自身 2 HP，使該卡傷害 +3。
* **Action: 51% Attack (51% 算力打擊)** | 2 Mana
    * 造成 4 點傷害。若自身 HP 低於 15，則觸發狂暴，造成 8 點傷害。
* **Item: Overclocked GPU (超頻顯示卡)** | 2 Mana
    * 裝備後，每回合開始時額外抽 1 張牌，但固定流失 1 HP。

### 🔮 The Genesis-Idols (創世偶像)
* **定位：** 魔法、輔助、跳費大招，剋制防禦陣營。
* **Leader: Aura (以太精靈)**
    * *技能：* 質押反饋。每使用一張 Item (裝備) 卡，回復 2 點 HP 並臨時增加 1 點最大 Mana。
* **Action: Flash Loan (閃電貸)** | 0 Mana
    * 本回合立刻獲得 4 點 Mana，但下一回合最大 Mana 減少 2 點。
* **Action: Genesis Block (創世區塊・大爆發)** | 9 Mana
    * 對敵人造成 15 點毀滅性傷害，並回復自身所有血量（終極翻盤大招）。

---

## 5. 系統架構 (System Architecture)

採用 **TypeScript Monorepo (Turborepo)** 確保前後端與 AI 代理人間的型別 100% 同步。

* **`packages/game-engine` (核心狀態機):**
    * 純 TypeScript 撰寫的回合制運算核心。負責驗證出牌合法性、計算傷害與處理疲勞機制。由 Web 前端與 Agent Node 共同引入。
* **`apps/agent-node` (AI 代理服務):**
    * Node.js 服務。整合 0G Labs API 進行策略推論，並透過 Gensyn AXL SDK 發送 `{"action": "PLAY", "cardId": "..."}` 至對手節點。
* **`apps/web` (前端介面):**
    * Next.js 構建。提供玩家卡牌構築、策略輸入，以及利用 Framer Motion 渲染從 AXL 攔截到的即時對戰畫面。
* **`apps/contracts` (智能合約):**
    * Solidity 撰寫。包含獎勵池邏輯，由贏家 Agent 透過 KeeperHub SDK 在鏈上觸發呼叫。

---

