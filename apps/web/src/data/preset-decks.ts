export interface PresetDeck {
  id: string;
  name: string;
  nameZh: string;
  faction: string;
  leaderId: string;
  leaderName: string;
  cardIds: string[];
  tacticalPrompt: string;
  strategy: string;
  strategyZh: string;
  pros: string[];
  prosZh: string[];
  cons: string[];
  consZh: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  difficultyZh: string;
  color: string;
}

export const PRESET_DECKS: PresetDeck[] = [
  {
    id: 'cypher-fortress',
    name: 'Iron Fortress',
    nameZh: '鐵壁要塞',
    faction: 'CYPHER_LIVE',
    leaderId: 'cypher_leader_c',
    leaderName: 'Iron-Bastion',
    cardIds: [
      'cypher_003', 'cypher_003',
      'cypher_008', 'cypher_008',
      'cypher_012', 'cypher_012',
      'cypher_013', 'cypher_013',
      'cypher_005',
      'cypher_010',
      'cypher_015', 'cypher_015',
      'cypher_017',
      'neutral_006', 'neutral_006',
    ],
    tacticalPrompt: 'Play shield cards as early as possible to build up defenses. Use Hardware Security Module and Node Validator to create persistent armor. Save Consensus Shield and Blockchain Fortress for emergencies when HP drops below 20. Maintain at least 3 Shield at all times. Use Hash Rate Surge to generate mana for bigger shield plays.',
    strategy: 'Maximum defense with Iron-Bastion\'s +3 flat armor reducing every hit. Stack shield early, let armor do the work. Nearly impossible to burst down.',
    strategyZh: '搭配鐵壁要塞的 +3 固定護甲，最大化防禦效果。早期堆疊護盾，讓護甲自動減傷。幾乎無法被爆發性傷害擊倒。',
    pros: ['Extremely durable — difficult to kill', 'Flat armor makes every hit feel smaller', 'Strong against aggressive Void decks', 'Consistent early game with cheap shield cards'],
    prosZh: ['極度耐打，難以被擊殺', '固定護甲讓每次攻擊感覺更弱', '對激進的虛空牌組有強大優勢', '廉價護盾牌讓前期非常穩定'],
    cons: ['Low offense — games go long', 'Vulnerable to Genesis mana control late game', 'Struggles against reflect and damage-bypass effects'],
    consZh: ['攻擊力低，遊戲容易拖長', '後期容易被創世偶像的法力優勢壓制', '對反射和穿透傷害效果較弱'],
    difficulty: 'Beginner',
    difficultyZh: '新手',
    color: '#0099cc',
  },
  {
    id: 'void-execute',
    name: 'Execute Protocol',
    nameZh: '處決協議',
    faction: 'VOID_STREAMERS',
    leaderId: 'void_leader',
    leaderName: 'Null.exe',
    cardIds: [
      'void_001', 'void_001',
      'void_004', 'void_004',
      'void_007', 'void_007',
      'void_003', 'void_003',
      'void_015', 'void_015',
      'void_017',
      'void_014',
      'neutral_013', 'neutral_013',
      'neutral_010',
    ],
    tacticalPrompt: 'Open aggressively with low-cost damage cards to chip away at enemy HP. Prioritize cards that deal bonus damage when opponent is below 15 HP. Save high-damage cards like Buffer Overflow for the finishing combo. Use System Crash for mana refund to chain multiple damage cards. When opponent drops below 15 HP, go all-in with execute cards — Null.exe passive doubles the next hit.',
    strategy: 'Chip damage + double-damage execute combo. Bait opponents into low HP, then detonate with Null.exe passive for massive burst.',
    strategyZh: '持續消耗 + 雙倍傷害處決連擊。引誘對手進入低血量，再用虛空破滅的被動觸發巨大爆發。',
    pros: ['Explosive finishing potential with Null.exe passive', 'Lots of conditional damage bonuses stack up', 'Cheap cards allow playing multiple per turn', 'Strong against Genesis healers — can out-race'],
    prosZh: ['搭配虛空破滅被動的驚人收尾能力', '多個條件傷害加成可以疊加', '廉價牌讓每回合可以打出多張', '對創世偶像的治療型牌組有反制能力'],
    cons: ['Fragile — almost no defense', 'Needs opponent to be low HP to maximize damage', 'Can run out of steam against slow defensive decks'],
    consZh: ['脆弱，幾乎沒有防禦力', '需要對手血量低才能最大化傷害', '對緩慢的防禦型牌組可能後勁不足'],
    difficulty: 'Intermediate',
    difficultyZh: '中級',
    color: '#cc0044',
  },
  {
    id: 'genesis-control',
    name: 'Idol Convergence',
    nameZh: '偶像匯聚',
    faction: 'GENESIS_IDOLS',
    leaderId: 'genesis_leader_b',
    leaderName: 'Nova-Aria',
    cardIds: [
      'genesis_004', 'genesis_004',
      'genesis_001', 'genesis_001',
      'genesis_005', 'genesis_005',
      'genesis_010', 'genesis_010',
      'genesis_020', 'genesis_020',
      'genesis_009',
      'genesis_017',
      'neutral_001', 'neutral_001',
      'neutral_007',
    ],
    tacticalPrompt: 'Draw as many cards as possible in the early game using Fan Support and Encore Performance. Use Mana Crystal and Genesis Spark to build mana advantage. Nova-Aria draws 1 extra card per turn — maximize hand size. Heal proactively with Healing Song to stay healthy. Once you have 6+ mana, dump your hand with multiple spells per turn. Save Genesis Protocol for emergency heals.',
    strategy: 'Card advantage engine. Nova-Aria extra draw every turn lets you see more cards. Ramp mana fast, then overwhelm with a massive card-rich late game.',
    strategyZh: '卡牌優勢引擎。新星詠者每回合額外抽一張牌讓你看到更多牌。快速加速法力，然後用大量卡牌優勢的後期壓倒對手。',
    pros: ['Nova-Aria passive provides consistent card advantage every turn', 'Excellent late game — never runs out of options', 'Flexible: can heal, shield, or deal damage situationally', 'Mana acceleration leads to explosive turns'],
    prosZh: ['新星詠者被動提供穩定的每回合卡牌優勢', '後期強大，永遠不缺選擇', '靈活：可以根據情況治療、護盾或造成傷害', '法力加速讓某些回合可以打出爆炸性操作'],
    cons: ['Slow start — weak against aggressive Void rush', 'Dependent on drawing key mana cards early', 'Complex to pilot optimally — requires good prompt writing'],
    consZh: ['開局緩慢，容易被虛空的激進進攻壓制', '依賴早期抽到關鍵法力牌', '最佳操作較複雜，需要良好的戰術提示'],
    difficulty: 'Advanced',
    difficultyZh: '進階',
    color: '#8800cc',
  },
];
