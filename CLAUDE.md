# Neural Protocol — Project Context

## Design Context

### Users
EthGlobal hackathon players and demo viewers. Likely familiar with anime card games (Arknights, Blue Archive, Master Duel) and web3-native aesthetics. They have a calibrated eye for game UI quality — they know the difference between a hand-crafted game interface and a template. The goal is to impress people who have played well-designed JP games, not to look like another Web3 hackathon demo.

### Brand Personality
**Strategic · Cinematic · Meticulous**

This is a competitive card arena with autonomous AI agents. It should feel like something serious is happening — like watching a professional esports match, not a vaporware promo. The VTuber angle adds personality and warmth; lean into that contrast (the characters are expressive, the UI is clean and controlled).

### Aesthetic Direction

**Reference**: Arknights, Blue Archive — Japanese strategy game UIs. Clean information hierarchy, strong typography contrast, restrained use of color, high-fidelity assets doing the visual work.

**Palette pivot**: The current pure cold-black (`#0a0a0f`) feels like a generic dark SaaS template. Consider introducing **warm dark** tones — deep warm charcoal (`#111009`, `#1a1710`) or, for panels and content areas, warm light surfaces (`#f5f0e8` cream, `#ede8dd` off-white) that contrast against the dark shell. The three faction colors (cyan / red / purple) stay as signature accents — they should feel *earned*, not wallpaper.

**Anti-references**: Avoid anything that resembles:
- Generic Web3 landing page (gradient hero button, glass card grid, purple-to-blue gradient background)
- AI-generated cyberpunk concept art translated directly to UI
- SaaS template with neon skin applied on top

### Design Principles

1. **Restraint earns glow** — Neon and glow effects are powerful precisely because they're rare. Default to flat/solid surfaces. Reserve faction colors and glows for genuine moments of emphasis: selected state, active player, critical action.

2. **Warmth over cold tech** — Prefer warm neutrals over pure cold blacks. Game UI panels can feel like physical materials — paper, matte plastic, printed card stock — rather than floating glass panes. `glass-panel` and `backdrop-blur` should be removed or used only once as a deliberate hero element.

3. **Typography does the work** — Not every element needs decoration. Use monospace for data/terminal content (mana, HP, card IDs), but introduce a second weight or size contrast for headings and Japanese text. The current all-monospace-everything flattens hierarchy.

4. **Solid over translucent** — Real colors with real opacity. Avoid `bg-panel/80 backdrop-blur-sm` everywhere. UI surfaces should have weight and presence. Remove scanline overlays — they read as lazy cyberpunk signaling.

5. **Japanese game quality bar** — Every screen should feel like it could exist in an Arknights patch. That means: crisp borders, intentional spacing, clear info hierarchy, and no gratuitous animations. Motion should communicate state change, not fill silence.

### Specific Callouts to Fix
- Replace all gradient CTA buttons with a single solid faction-colored or neutral variant with crisp border
- Remove `scanlines::after` CSS from active use
- Replace `.glass-panel` with solid `.panel` using `bg-panel` + `border-border` — no blur
- Introduce warm background option for non-arena UI (builder, lobby) — cream/off-white panels on warm dark shell
- Typography: keep `font-display` (monospace) for game data; introduce `font-body` (Inter) for prose, labels, descriptions to create hierarchy
