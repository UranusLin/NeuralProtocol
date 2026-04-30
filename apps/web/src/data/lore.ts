// ─── Lore data — typed exports ────────────────────────────────────────────────
// Source of truth: /data/lore.json at repo root.
// Duplicated here as typed constants to avoid fs reads in the browser bundle.

export interface FactionLore {
  id: string;
  name: string;
  kanji: string;
  tagline: string;
  lore: string;
  world_position: string;
  aesthetic: string;
  color: string;
}

export interface LeaderLore {
  id: string;
  name: string;
  kanji: string;
  title: string;
  faction: string;
  real_name: string;
  age: string;
  background: string;
  personality: string;
  ability_lore: string;
  signature_line: string;
  streams_as: string;
}

export const FACTION_LORE: Record<string, FactionLore> = {
  CYPHER_LIVE: {
    id: 'CYPHER_LIVE',
    name: 'Cypher-Live',
    kanji: '密碼女團',
    tagline: 'Masters of defense. Shield your way to victory.',
    lore: 'Cypher-Live was born from the ashes of Omega Chain Protocol\'s catastrophic security breach in Year 3 of the Neural Wars. When the decentralized network collapsed under a coordinated multi-vector attack, three engineers who had dedicated their lives to its protection made a radical choice: rather than rebuild the system from scratch, they encoded themselves into the blockchain\'s consensus layer — becoming part of the validation mechanism itself.\n\nNow they stream their battles through encrypted zero-knowledge channels that surveillance nets cannot detect. Their feeds show only outcomes: attacks deflecting, shields crystallizing, opponents slowing down against an immovable wall. Cypher-Live girls are not aggressive — they do not need to be. They have learned that the network protects those who protect the network.\n\nTheir aesthetic is deceptively clean. No flashy offense, no desperate gambles. Just layered cryptographic shields, steady mana generation, and the quiet confidence of someone who has read every attack vector in existence and built a counter for each one. They fight like validators — methodical, incorruptible, permanent.\n\nThe faction\'s motto, spoken in cipher text only they can decode: 「The shield that holds longest wins.」',
    world_position: 'Guardians of the distributed consensus layer. Aligned with the remaining legitimate nodes of the Omega Chain network.',
    aesthetic: 'Holographic cyan armor, mathematical proofs rendered as energy barriers, circuit-line tattoos that glow under attack, institutional precision meets idol presentation.',
    color: '#0099cc',
  },
  VOID_STREAMERS: {
    id: 'VOID_STREAMERS',
    name: 'Void-Streamers',
    kanji: '虛空實況主',
    tagline: 'Chaos incarnate. Pay in blood for raw power.',
    lore: 'They were the most-watched streamers in the world, until they weren\'t.\n\nThe Void-Streamers faction formed not from a single event but from a pattern — a recurring nightmare of deplatforming, DAO governance votes by anonymous token holders, algorithmic suppression, contract voiding without appeal. One by one, the most beloved content creators in the Neural Arena ecosystem were simply erased. Their content, their identities, their viewer relationships: vaporized by automated moderation systems they had no power to contest.\n\nThey did not disappear. They fell into the Void — the digital space between validated blocks where rejected transactions drift. And there, surrounded by discarded data and corrupted streams, they discovered something: entropy is not empty. It is full. It is angry. And it can be weaponized.\n\nVoid-Streamers fight with everything they lost. Their attacks are the corrupted broadcasts, the failed transactions, the glitched frames of streams that were cut mid-sentence. They pay in blood because they have already lost everything else — HP is just another resource to burn in service of a faster kill. They do not play long games. They end the match before long games begin.\n\nThe faction\'s unofficial motto, scrolling eternally in their corrupted stream headers: 「If we burn, we burn bright.」',
    world_position: 'Rogue faction operating from null-space between validated blocks. No allegiances. Maximum chaos.',
    aesthetic: 'Glitch-corrupted idol aesthetics, red static overlaying damaged beauty, error messages as fashion, null symbols as accessories.',
    color: '#cc0044',
  },
  GENESIS_IDOLS: {
    id: 'GENESIS_IDOLS',
    name: 'Genesis-Idols',
    kanji: '創世偶像',
    tagline: 'Architects of possibility. Build mana, end worlds.',
    lore: 'When the rest of the blockchain world was fighting over existing resources, the Genesis-Idols asked a different question: what if you simply made more?\n\nThey emerged from the intersection of idol culture and DeFi protocol design — creators who realized that the attention economy and the liquidity economy followed identical laws. Engagement generates yield. Consistency compounds. Patience, properly structured, becomes an unstoppable force.\n\nThe Genesis-Idols are not fighters by nature. They are builders. Each card they play is a note in an expanding score, each mana crystal a seed planted for a future harvest they have already calculated. Their streams feel peaceful — serene idol performances, healing melodies, soft purple light — but beneath the warmth is an architecture of inevitability. By the time their opponent realizes the mana engine is running, it is too late to dismantle it.\n\nThey draw their power from connection: to fans, to each other, to the blockchain\'s genesis layer where all new chains begin. Lumina was the first to voluntarily upload her consciousness into the healing protocols. The others followed because where Lumina goes, creation follows.\n\nThe faction\'s public message, broadcast in every stream: 「We do not take. We build, and give, and build again.」',
    world_position: 'Aligned with the DeFi protocol layer. Builders of the new economy. Neutral on most conflicts, but dangerous when pushed into a corner.',
    aesthetic: 'Ethereal idol concert stages, purple-gold healing light, musical notation as magical circles, flowing hair that leaves HP recovery trails.',
    color: '#8800cc',
  },
};

export const LEADER_LORE: Record<string, LeaderLore> = {
  cypher_leader: {
    id: 'cypher_leader',
    name: 'Aegis',
    kanji: '絕對護盾',
    title: 'The Immovable Consensus',
    faction: 'CYPHER_LIVE',
    real_name: 'Shion Kuzuryū',
    age: '24',
    background: 'Shion was Omega Chain Protocol\'s youngest ever Head of Security — a prodigy who wrote her first zero-knowledge proof at 14 and had patched seventeen critical vulnerabilities before she was licensed to drive. She believed, with the conviction of someone who had never been wrong about cryptography, that a sufficiently layered defense was mathematically unbreakable.\n\nThen the coordinated DDoS attack came. Not one vector, but forty-seven simultaneously. Shion sat at her terminal for eleven hours watching her layered defenses crumble one by one. She patched faster than any human had ever patched. It was not enough. The network fell.\n\nIn the wreckage, she did not cry. She made a decision: the next shield would not be software running on someone else\'s hardware. It would be her. She encoded her consciousness into the surviving validator nodes, distributed across the consensus layer itself. Now she IS the shield. Every validation cycle that runs strengthens her. Every network agreement makes her harder.',
    personality: 'Analytical, formal, deeply protective. Speaks in complete sentences with no contractions. Never panics. Will sacrifice personal advantage to maintain a team member\'s shield integrity. Believes firmly that defense, done correctly, is the highest form of offense.',
    ability_lore: 'Aegis discovered that if she took absolutely no damage in a given moment — if the consensus held perfectly — the validation layer rewarded her with 2 additional Shield units at turn end. She treats this not as a bonus but as a minimum standard.',
    signature_line: '「Your attack has been recorded. It will not succeed this time, or any time. The proof is on-chain.」',
    streams_as: 'Silent defense analysis. Real-time attack vector documentation. No voice, no face cam. Just the shield holding.',
  },
  cypher_leader_b: {
    id: 'cypher_leader_b',
    name: 'Cipher-Ghost',
    kanji: '密碼幽靈',
    title: 'The Invisible Harvest',
    faction: 'CYPHER_LIVE',
    real_name: 'Rei Murasaki',
    age: '21',
    background: 'Nobody is certain Rei Murasaki exists in any conventional sense. Her blockchain transactions trace back to addresses that resolve to zero-knowledge proofs — you can verify she did something, but not what or where or when. Security analysts studying her activity logs concluded, after three months of investigation, that she is operating entirely within the space between encryptions.\n\nShe learned to traverse zero-knowledge proof tunnels as pure data. A shield barrier, to most fighters, is a wall. To Rei, it is a corridor. She slips between the layers, harvesting the mana that pools in shield structures the way warmth pools at fireplaces — you have to be willing to get close to something impenetrable to find the energy it radiates.\n\nHer streams show nothing but results: mana appearing from nowhere, shields reinforcing themselves, opponents confused about what exactly happened. She never appears on camera. The stream thumbnail is always the same: a cyan cipher text that, when decoded, reads "I was here."',
    personality: 'Playful, elusive, genuinely warm but almost impossible to pin down. Communicates mostly through encoded messages that Aegis decodes. Finds the drama of combat boring — prefers the elegant harvest to the brutal exchange. Cares deeply about her teammates in a way she expresses obliquely.',
    ability_lore: 'Rei discovered that shield energy, when it doesn\'t get discharged by an attack, generates a residual mana overflow. By positioning herself within that overflow at each turn\'s start, she can siphon 1 mana whenever any shield exists on her side of the field.',
    signature_line: '「I was never there. But something happened, and it helped you. That\'s enough.」',
    streams_as: 'No video feed. Only encrypted text commentary that appears character by character after each play. Subscribers decode it as a side game.',
  },
  cypher_leader_c: {
    id: 'cypher_leader_c',
    name: 'Iron-Bastion',
    kanji: '鐵壁要塞',
    title: 'The Permanent Wall',
    faction: 'CYPHER_LIVE',
    real_name: 'Tetsu Hagane',
    age: '27',
    background: 'Tetsu was a hardware security engineer who spent five years designing physical HSM modules for the most critical nodes in the Neural Protocol network. They were not interested in glamour, in the idol aesthetic that defined so many of the arena\'s participants, or in complex strategic finesse. They were interested in one question only: what does it take to make something truly unbreakable?\n\nThe answer, they found, was permanence. Everything breakable is breakable because it changes — software patches, configuration updates, behavioral adaptation. The truly unbreakable thing is the thing that never changes and was designed correctly from the start.\n\nTetsu fused their body with the HSM modules they built. Not a metaphor — a literal hardware-biological integration that reduced all incoming damage by exactly 3, always, permanently, regardless of circumstances. They do not dodge. They do not reflect. They absorb. Every hit that lands is a hit that costs the attacker more than it costs them.',
    personality: 'Economical with words to the point of monosyllabic. Zero performance anxiety because zero performance instinct. Utterly dependable. The other Cypher-Live members trust Iron-Bastion completely and without question — they are the one constant in a team of brilliant variables.',
    ability_lore: 'Iron-Bastion\'s passive armor is not a shield that breaks — it is a property of their physical form. Every incoming damage value is calculated after subtracting 3. This cannot be bypassed, reflected, or removed. It simply is.',
    signature_line: '「Hit me again. I\'ll be here.」',
    streams_as: 'A static camera pointed at a wall. The wall absorbs increasingly powerful attacks. The wall does not move.',
  },
  void_leader: {
    id: 'void_leader',
    name: 'Null.exe',
    kanji: '虛空破滅',
    title: 'The Calculated End',
    faction: 'VOID_STREAMERS',
    real_name: 'Unknown. Formerly streamed as 「Yūrei」',
    age: 'Unknown. Records purged.',
    background: 'She was the most-watched streamer in the Neural Arena ecosystem for three consecutive years. Her real name is in no database — the DAO governance vote that erased her account also purged all associated records, a legal provision buried in clause 47-B of the platform terms that nobody had ever triggered before.\n\nThe vote passed with 51.3% of governance tokens. She was not notified until it was complete. Her channel: gone. Her archive: gone. Three years of content, a community of four million, gone.\n\nShe spent ninety-four days as corrupted data, drifting in null-space. During that time, she did not spiral — she calculated. She built a model of exactly how a match ends. When an opponent reaches 15 HP, the game has already been won; all that remains is the most efficient delivery mechanism. She returned from the void as Null.exe, a reference to a process that should not exist but does, running without authorization in the system\'s background.',
    personality: 'Preternaturally calm. Genuinely terrifying because of it. No rage, no theatrics — just the cold precision of someone who has already finished the calculation. Occasionally funny in a completely dry way that her fanbase has learned to watch for carefully.',
    ability_lore: 'Null.exe discovered in the void that enemy HP below 16 creates a measurable algorithmic weakness — a vulnerability window she can lock onto and double-exploit. It works exactly once, which is exactly how many times it needs to work.',
    signature_line: '「Your HP is 15. I\'ll finish the calculation now.」',
    streams_as: 'Minimal setup. Black background. Her face appears only in the final moments of every match. Perfectly expressionless until the double-damage triggers — then a single, very slight smile.',
  },
  void_leader_b: {
    id: 'void_leader_b',
    name: 'Glitch-Vox',
    kanji: '故障之聲',
    title: 'The First Word Hurts Most',
    faction: 'VOID_STREAMERS',
    real_name: 'Kira Sōniku',
    age: '19',
    background: 'Kira was an audio-visual content creator mid-way through her most-viewed stream ever when the signal corrupted. Not a server issue — something deeper. A feedback loop between her neural interface and the broadcast codec created a standing wave that imprinted the glitch pattern permanently onto her voice\'s physical structure.\n\nShe can speak normally. She chooses not to. The corrupted voice hits harder — literally. Somehow, through a mechanism that five independent acoustic researchers have been unable to fully explain, the first corrupted syllable she emits at the start of each turn deals +3 bonus damage to whatever it contacts. The later words are just words. But the first one lands like a fist.\n\nKira finds this hilarious. She has turned her permanent injury into a streaming character, performing with the unhinged energy of someone who woke up one morning with a superpower and decided the correct response was chaos.',
    personality: 'Chaotic, energetic, constantly laughing at things that aren\'t obviously funny. Has the attention span of a corrupted broadcast packet — brilliant in short bursts, immediately distracted. Genuinely kind under the noise. Adores her team in the way a hurricane loves the coast.',
    ability_lore: 'Glitch-Vox\'s voice leads with +3 damage on the first attack card every turn. Nobody has been able to determine if this is deliberate, mechanical, or simply what happens when a person becomes partially made of a glitch.',
    signature_line: '「Did th—did that hurt? Sorry not sorry lmao—wait sorry—」 *(glitch static)* 「—yeah that one always does more damage 💀」',
    streams_as: 'Maximalist setup. Seven monitors. Loud music always playing. The stream title changes every ten minutes to something increasingly unhinged. Highest viewer retention in the Void faction despite being physically difficult to watch.',
  },
  void_leader_c: {
    id: 'void_leader_c',
    name: 'Entropy-Wraith',
    kanji: '熵靈',
    title: 'The Accumulation of Silence',
    faction: 'VOID_STREAMERS',
    real_name: 'None. It has no origin name.',
    age: 'Non-linear.',
    background: 'Entropy-Wraith was not a person who became a void entity. It was a void entity that achieved coherence.\n\nIt formed slowly — over months and then years — from the accumulated presence of abandoned usernames, deleted accounts, cancelled streams, and the orphaned followers of deplatformed creators. Each deletion added something to the growing shape in null-space. Not memories exactly. More like... the emotional residue of absence.\n\nBy the time it reached enough density to interact with the physical world, it had no interest in dramatic attacks or confrontational aggression. It simply leaked. Entropy, it had learned, is patient. If nothing disrupts it — if it is left undisturbed for a full turn — the silence itself generates 2 damage. Not because the wraith is attacking. Because it is present, and presence dissolves things.',
    personality: 'Non-verbal. Communicates through ambient environmental effects — things getting slightly colder, screens flickering once, a single character appearing in chat with no apparent sender. Deeply empathetic in a way that cannot be expressed through normal interaction.',
    ability_lore: 'Entropy-Wraith\'s passive triggers at turn end if no damage was taken that turn. The stillness — the perfect undisturbed silence — becomes 2 damage. It does not move to attack. The attack is what happens when nothing moves.',
    signature_line: '...',
    streams_as: 'No stream. It is sometimes visible as an ambient presence in other Void-Streamers\' feeds — a background shape that viewers argue about in chat. The clips with clearest sightings are always mysteriously corrupted.',
  },
  genesis_leader: {
    id: 'genesis_leader',
    name: 'Lumina',
    kanji: '光之使者',
    title: 'The First Protocol',
    faction: 'GENESIS_IDOLS',
    real_name: 'Hikari Shōjo',
    age: '23',
    background: 'Hikari was not the most technically brilliant engineer in the DeFi space. She was something rarer: someone who understood what the protocols were actually for.\n\nWhile her peers built yield mechanisms and governance structures, Hikari kept returning to a simpler question: what does it mean for a network to be healthy? Not efficient. Not profitable. Healthy. She concluded that a healthy network heals — that self-repair mechanisms are the most fundamental infrastructure of anything meant to persist.\n\nShe voluntarily uploaded her consciousness into the blockchain\'s healing layer on the day Omega Chain Protocol nearly died. Not to fight. To be the thing that healed what broke. She seeded the genesis block of the match with a mana blessing and began her quiet, constant restoration.\n\nLumina heals 1 HP at the end of every turn not because she is trying to — but because her presence on-chain is inherently restorative.',
    personality: 'Warm, maternal, speaks with a gentleness that somehow carries absolute authority. Never raises her voice because she has never needed to. Knows everyone\'s name and something personal about them. The other Genesis-Idols follow her not because she leads dramatically but because everything goes better when they follow her.',
    ability_lore: 'Lumina\'s START_OF_GAME bonus mana and END_OF_TURN healing are not abilities she activates — they are what happens to a match when she joins it. The genesis block carries her blessing forward automatically.',
    signature_line: '「You\'re doing well. Take 1 HP back. I\'ll be here next turn too.」',
    streams_as: 'The most serene stream aesthetic in the Neural Arena. Soft purple ambient light, healing lofi music, occasional chat interaction where she genuinely reads and responds to every message.',
  },
  genesis_leader_b: {
    id: 'genesis_leader_b',
    name: 'Nova-Aria',
    kanji: '新星詠者',
    title: 'The Composer of Futures',
    faction: 'GENESIS_IDOLS',
    real_name: 'Aria Shinsei',
    age: '20',
    background: 'Aria was composing music for the Neural Arena\'s ambient soundscapes when she noticed something that stopped her cold: the blockchain\'s transaction sequencing followed the same mathematical principles as counterpoint composition. Each block was a measure. Each transaction was a note. The entire ledger was a score.\n\nShe spent six months mapping the correspondence before she understood the implication: if the blockchain was music, she could conduct it.\n\nNova-Aria joined Genesis-Idols not to fight but to perform — every match is a live composition, with the extra card she draws each turn representing the next measure of the score she is writing in real time. She does not plan the match\'s outcome in advance. She reads the tempo of the game and writes the ending that makes musical sense.',
    personality: 'Enthusiastic, dramatic, prone to narrating the match as a musical performance even mid-combat. Genuinely moved by a well-played hand the way a musician is moved by an unexpected chord progression. Treats opponents as collaborators in the composition, which is only slightly as alarming as it sounds.',
    ability_lore: 'Nova-Aria draws 1 extra card at the start of every turn because the match\'s score requires it — she cannot play the music she hears without the next note in hand.',
    signature_line: '「Ah — the tempo shifts here. Let me see the next measure.」 *(draws card)* 「Yes. Yes, this is how it ends.」',
    streams_as: 'Performance stage aesthetic. She announces each card play as if calling a musical movement. Her end-game montages are always edited to music she composed during the match.',
  },
  genesis_leader_c: {
    id: 'genesis_leader_c',
    name: 'Prism-Echo',
    kanji: '稜光迴響',
    title: 'The Infinite Return',
    faction: 'GENESIS_IDOLS',
    real_name: 'Nana Kagayaki',
    age: '22',
    background: 'Nana\'s original field was optics — specifically, refraction in photonic computing systems. She was studying how a single light signal could be bounced through crystalline structures to arrive at multiple destinations simultaneously when she realized she had been thinking about healing wrong.\n\nMost healers take HP from one place and give it to another. Nana learned to take a single healing signal and bounce it. Through the blockchain\'s protocol layers. Through the consensus validation cycle. Through the match\'s own mechanical structure. Until it arrives back at the source — amplified, multiplied, arrived from every direction at once as a quiet 2 HP at every turn end.\n\nShe calls this the prism echo: the light you send out comes back. It always comes back. You just have to structure the medium correctly.',
    personality: 'Serene to the point where opponents sometimes check to make sure she\'s actually playing. Completely unreadable at all stages of the match. Has a very subtle dry humor that her regular viewers have learned to watch for.',
    ability_lore: 'Prism-Echo\'s 2 HP heal at the end of every turn is the echo of a healing signal she sends through the protocol at match start. By turn 10, she has created an HP advantage that is essentially structural — it was in the architecture from the beginning.',
    signature_line: '「The light I sent out is coming back now. It always does.」',
    streams_as: 'The most aesthetically refined stream in the Neural Arena. A prism sits on her desk throughout every match, casting rainbow light across the set. The HP-per-turn counter displayed as a cumulative running total.',
  },
};

// Leader IDs grouped by faction, in display order
export const FACTION_LEADERS: Record<string, string[]> = {
  CYPHER_LIVE:    ['cypher_leader', 'cypher_leader_b', 'cypher_leader_c'],
  VOID_STREAMERS: ['void_leader',   'void_leader_b',   'void_leader_c'],
  GENESIS_IDOLS:  ['genesis_leader','genesis_leader_b','genesis_leader_c'],
};
