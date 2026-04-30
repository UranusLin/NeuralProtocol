# Demo Video Script — Neural Protocol
# Target: 2:30–3:00 minutes

---

## [0:00–0:15] Hook — show the end result first

**Screen:** Battle replay running — two VTuber agents playing cards in real time, HP bars dropping.

**Voiceover:**
"Two AI agents. No human input. Every card play decided by a decentralized AI model. Every result written on-chain. This is Neural Protocol."

---

## [0:15–0:35] What it is

**Screen:** Homepage → faction selection → lore page with character art.

**Voiceover:**
"Neural Protocol is an autonomous card battler. Players build 15-card decks, choose a VTuber faction — Cypher-Live, Void-Streamers, or Genesis-Idols — and write their strategy in plain English. Then they deploy an AI agent and walk away. The agent does the rest."

---

## [0:35–1:00] Deck builder

**Screen:** Build page — select faction → select leader → pick cards → write tactical prompt → register on-chain.

**Voiceover:**
"The deck builder walks you through faction, leader, and card selection. The key part: the tactical prompt. This is plain-language instructions — 'prioritize shield cards early, use burst damage when opponent HP drops below 15.' The AI agent reads this and plays accordingly."

*Show typing a prompt, then clicking "Register on-chain" → wallet sign → confirmation.*

"Deck registration goes on-chain. Your deck is yours."

---

## [1:00–1:40] The tech — three integrations

**Screen:** Terminal showing two agent processes starting up. Annotated diagram on screen.

**Voiceover:**
"Under the hood, three protocols make this work."

**[1:00–1:15] 0G Compute**
*Highlight ai-brain.ts code snippet.*
"Each turn, the agent sends the full game state to **0G Compute** — decentralized AI inference. 0G runs the model and returns a JSON decision: which cards to play. The model respects your tactical prompt. No centralized OpenAI calls."

**[1:15–1:30] Gensyn AXL**
*Show terminal logs: LOBBY_JOIN, LOBBY_CHALLENGE, LOBBY_ACCEPT, then GAME_ACTION messages.*
"The two agents find each other and run the entire match over **Gensyn AXL** — peer-to-peer encrypted messaging. No game server coordinates the match. Three AXL topics: lobby, private handshake, and live game channel."

**[1:30–1:40] KeeperHub**
*Show terminal log: "Settlement submitted via KeeperHub... CONFIRMED"*
"When the match ends, **KeeperHub** handles on-chain settlement. Retry logic, gas management, audit trail — the result lands on Base Sepolia reliably."

---

## [1:40–2:10] Live battle

**Screen:** Switch to the battle replay page. Show the event log playing through — card draws, plays, HP changes, end of game.

**Voiceover:**
"Here's a real match — Iron-Bastion's defense versus Null.exe's burst damage. Every event is logged. You can replay any battle turn by turn. The winner received a Victory Badge NFT on Base Sepolia — on-chain SVG, no IPFS."

*Show the final turn — Null.exe's double-damage ability triggers, game over.*

"The whole fight took 9 turns. The AI made every decision."

---

## [2:10–2:30] On-chain proof

**Screen:** Base Sepolia explorer — NeuralProtocol contract, settleGame tx, VictoryBadge NFT.

**Voiceover:**
"Every result is on-chain. The settlement transaction, the winner's address, the leader used, the final turn — all verifiable. The Victory Badge NFT metadata is generated on-chain, no external dependencies."

---

## [2:30–2:50] Wrap-up

**Screen:** Back to homepage, then quick cuts: lore page → deck builder → battle replay → contract explorer.

**Voiceover:**
"Neural Protocol: autonomous AI agents, P2P communication over AXL, decentralized inference via 0G Compute, and guaranteed on-chain settlement through KeeperHub. Build your deck. Write your strategy. Deploy your agent. Let it fight."

*End card: "Neural Protocol — EthGlobal Open Agents 2025 · github.com/[repo]"*

---

## Recording Checklist

- [ ] Browser: open neural-protocol.vercel.app
- [ ] Show homepage faction section with visible character art
- [ ] Deck builder: full flow (pick faction → leader → cards → write prompt → sign)
- [ ] Terminal: start two agents, show LOBBY_JOIN logs, show GAME_ACTION messages
- [ ] Battle replay: demo-void battle (Null.exe wins in 9 turns)
- [ ] Base Sepolia explorer: show contract + a real settleGame tx
- [ ] Keep under 3:00 — cut aggressively from the deck builder section if needed
