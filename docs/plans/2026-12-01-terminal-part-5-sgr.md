# terminal-part-5-sgr: Implementation Plan

**Spec:** docs/specs/2026-12-01-terminal-part-5-sgr-design.md
**Goal:** Convert the author's Section 4 learning note on SGR color codes into `src/content/notes/terminal/05-escape-sequence-part-4.md` and pair it with four standalone dark-theme terminal SVG diagrams under `public/images/notes/terminal/`.
**Architecture:** Four independent 960px-wide SVG diagrams live under `public/images/notes/terminal/` using the terminal series window chrome, `JetBrains Mono` typography, `src/styles/tokens.css` colors, and explicit `x` coordinates for aligned columns. `src/content/notes/terminal/05-escape-sequence-part-4.md` presents the converted blog post and embeds all four SVGs via lazy `<img>` tags without touching Astro layouts, CSS, or other articles.

## Global constraints

- Zero new runtime or dev dependencies.
- Reuse the exact visual language of existing terminal series SVGs (`public/images/notes/terminal/*.svg`) and `src/styles/tokens.css` (`#0B0F19`, `#0F1422`, `#141A2B`, `#1E2437`, `#2A3150`, `#F1F5FF`, `#D8D9F7`, `#8C93BA`, `#38BDF8`, `#8BD5A8`, `#B49CF5`, `#F2C47E`, `#F27A9B`, `#7AA2F7`).
- Embed SVGs with lazy `<img>` tags rather than inline `<svg>` so HTML size stays inside the 30KB gzipped budget enforced by `scripts/size.mjs`.
- Use explicit `x` coordinates for aligned columns inside SVG `<text>` elements instead of space padding.
- Keep prose compliant with plain typography (no em dashes, en dashes, or prose semicolons, straight quotes only, sentence case headings, no bold label lists).
- Run limits: at most 3 verify rounds, at most $0 on paid runs.

### Task 1: Create SGR sequence anatomy and color mode cost SVG → verify: `xmllint --noout public/images/notes/terminal/sgr-sequence-and-color-costs.svg` and `rsvg-convert public/images/notes/terminal/sgr-sequence-and-color-costs.svg -o /tmp/verify-sgr-sequence-and-color-costs.png` exit 0 and `/tmp/verify-sgr-sequence-and-color-costs.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/sgr-sequence-and-color-costs.svg`

- [x] Step 1: Write `public/images/notes/terminal/sgr-sequence-and-color-costs.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="440" viewBox="0 0 960 440" role="img" aria-label="Breakdown of SGR sequence ESC[1;31;44m applied left to right and byte cost comparison of 8-color, 256-color, and truecolor red foreground codes">
  <defs>
    <marker id="arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8"/>
    </marker>
  </defs>

  <rect x="1" y="1" width="958" height="438" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">sgr sequence anatomy (esc[1;31;44m) and color mode byte costs</text>

  <!-- Panel 1: SGR Sequence Breakdown -->
  <rect x="28" y="58" width="904" height="188" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="82" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">1. Combining SGR parameters left to right: ESC [ 1 ; 31 ; 44 m</text>

  <!-- CSI introducer -->
  <rect x="46" y="98" width="112" height="56" rx="8" fill="#1E2437" stroke="#F2C47E" stroke-width="1.3"/>
  <text x="102" y="122" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">ESC [</text>
  <text x="102" y="143" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">CSI (1B 5B)</text>

  <!-- Param 1: bold -->
  <rect x="172" y="98" width="114" height="56" rx="8" fill="#1E2437" stroke="#38BDF8" stroke-width="1.3"/>
  <text x="229" y="122" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">1</text>
  <text x="229" y="143" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">bold on</text>

  <text x="301" y="132" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="16" font-weight="700">;</text>

  <!-- Param 31: fg red -->
  <rect x="316" y="98" width="114" height="56" rx="8" fill="#1E2437" stroke="#F27A9B" stroke-width="1.3"/>
  <text x="373" y="122" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">31</text>
  <text x="373" y="143" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">fg = red</text>

  <text x="445" y="132" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="16" font-weight="700">;</text>

  <!-- Param 44: bg blue -->
  <rect x="460" y="98" width="114" height="56" rx="8" fill="#1E2437" stroke="#7AA2F7" stroke-width="1.3"/>
  <text x="517" y="122" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">44</text>
  <text x="517" y="143" text-anchor="middle" fill="#7AA2F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">bg = blue</text>

  <!-- Final byte m -->
  <rect x="590" y="98" width="114" height="56" rx="8" fill="#1E2437" stroke="#B49CF5" stroke-width="1.3"/>
  <text x="647" y="122" text-anchor="middle" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">m</text>
  <text x="647" y="143" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">final (SGR)</text>

  <!-- Result preview card -->
  <rect x="720" y="98" width="194" height="132" rx="8" fill="#141A2B" stroke="#8BD5A8" stroke-width="1.3"/>
  <text x="817" y="121" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Active setting</text>
  <rect x="742" y="134" width="150" height="40" rx="6" fill="#23458A" stroke="#7AA2F7" stroke-width="1.2"/>
  <text x="817" y="159" text-anchor="middle" fill="#FF7A9C" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">Bold Red Text</text>
  <text x="817" y="197" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">applies to every</text>
  <text x="817" y="214" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">character drawn after</text>

  <!-- Left-to-right arrow -->
  <line x1="176" y1="172" x2="570" y2="172" stroke="#38BDF8" stroke-width="1.8" marker-end="url(#arrow-cyan)"/>
  <rect x="292" y="161" width="166" height="20" rx="4" fill="#0F1422"/>
  <text x="375" y="175" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">applied left to right</text>

  <!-- Quick reference pills -->
  <rect x="46" y="194" width="184" height="36" rx="6" fill="#141A2B" stroke="#2A3150" stroke-width="1"/>
  <text x="138" y="216" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">0 resets all settings</text>

  <rect x="244" y="194" width="212" height="36" rx="6" fill="#141A2B" stroke="#2A3150" stroke-width="1"/>
  <text x="350" y="216" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">30-37 fg | 40-47 bg</text>

  <rect x="470" y="194" width="234" height="36" rx="6" fill="#141A2B" stroke="#2A3150" stroke-width="1"/>
  <text x="587" y="216" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">39 / 49 restore default</text>

  <!-- Panel 2: Color mode byte costs -->
  <rect x="28" y="260" width="904" height="162" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="284" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">2. Byte cost to set a red foreground across color modes</text>

  <!-- Row 1: 8-color -->
  <text x="46" y="317" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">8-color ANSI</text>
  <text x="190" y="317" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">ESC[31m</text>
  <rect x="378" y="301" width="120" height="22" rx="5" fill="#8BD5A8" fill-opacity="0.22" stroke="#8BD5A8" stroke-width="1.2"/>
  <text x="808" y="317" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">5 bytes</text>

  <!-- Row 2: 256-color -->
  <text x="46" y="349" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">256-color</text>
  <text x="190" y="349" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">ESC[38;5;196m</text>
  <rect x="378" y="333" width="264" height="22" rx="5" fill="#F2C47E" fill-opacity="0.22" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="808" y="349" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">11 bytes</text>

  <!-- Row 3: Truecolor -->
  <text x="46" y="381" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Truecolor RGB</text>
  <text x="190" y="381" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">ESC[38;2;255;0;0m</text>
  <rect x="378" y="365" width="408" height="22" rx="5" fill="#F27A9B" fill-opacity="0.22" stroke="#F27A9B" stroke-width="1.2"/>
  <text x="808" y="381" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">17 bytes</text>

  <text x="46" y="408" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">For comparison, cursor move ESC[3C is 4 bytes: one truecolor switch (17 B) costs more than three moves (12 B).</text>
</svg>
```

- [x] Step 2: Run `xmllint --noout public/images/notes/terminal/sgr-sequence-and-color-costs.svg`
- [x] Step 3: Run `rsvg-convert public/images/notes/terminal/sgr-sequence-and-color-costs.svg -o /tmp/verify-sgr-sequence-and-color-costs.png` and inspect `/tmp/verify-sgr-sequence-and-color-costs.png` with `read_file` to verify alignment and zero clipped or overlapping text
- [x] Step 4: Commit `public/images/notes/terminal/sgr-sequence-and-color-costs.svg`

### Task 2: Create SGR state persistence across cursor move SVG → verify: `xmllint --noout public/images/notes/terminal/sgr-state-across-cursor-move.svg` and `rsvg-convert public/images/notes/terminal/sgr-state-across-cursor-move.svg -o /tmp/verify-sgr-state-across-cursor-move.png` exit 0 and `/tmp/verify-sgr-state-across-cursor-move.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/sgr-state-across-cursor-move.svg`

- [x] Step 1: Write `public/images/notes/terminal/sgr-state-across-cursor-move.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="420" viewBox="0 0 960 420" role="img" aria-label="Stream timeline showing ESC[31m A B ESC[3C C ESC[0m D where red SGR state persists across the 3-column cursor move until ESC[0m resets it">
  <rect x="1" y="1" width="958" height="418" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">sgr state stays in effect across cursor moves (read stream left to right)</text>

  <!-- Main Timeline Panel -->
  <rect x="28" y="58" width="904" height="288" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>

  <!-- Highlight column for ESC[3C (cursor move does not touch SGR) -->
  <rect x="480" y="70" width="108" height="264" rx="8" fill="#141A2B" stroke="#38BDF8" stroke-width="1.2" stroke-dasharray="4 3"/>
  <text x="534" y="88" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10" font-weight="700">cursor move</text>

  <!-- Lane labels -->
  <text x="46" y="122" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Stream</text>
  <text x="46" y="182" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Setting</text>
  <text x="46" y="240" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Does</text>
  <text x="46" y="298" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Screen</text>

  <!-- Row 1: Stream tokens -->
  <rect x="166" y="98" width="100" height="38" rx="6" fill="#1E2437" stroke="#F27A9B" stroke-width="1.3"/>
  <text x="216" y="122" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">ESC[31m</text>

  <rect x="272" y="98" width="100" height="38" rx="6" fill="#1E2437" stroke="#2A3150" stroke-width="1.2"/>
  <text x="322" y="122" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">A</text>

  <rect x="378" y="98" width="100" height="38" rx="6" fill="#1E2437" stroke="#2A3150" stroke-width="1.2"/>
  <text x="428" y="122" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">B</text>

  <rect x="484" y="98" width="100" height="38" rx="6" fill="#1E2437" stroke="#38BDF8" stroke-width="1.3"/>
  <text x="534" y="122" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">ESC[3C</text>

  <rect x="590" y="98" width="100" height="38" rx="6" fill="#1E2437" stroke="#2A3150" stroke-width="1.2"/>
  <text x="640" y="122" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">C</text>

  <rect x="696" y="98" width="100" height="38" rx="6" fill="#1E2437" stroke="#F2C47E" stroke-width="1.3"/>
  <text x="746" y="122" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">ESC[0m</text>

  <rect x="802" y="98" width="100" height="38" rx="6" fill="#1E2437" stroke="#2A3150" stroke-width="1.2"/>
  <text x="852" y="122" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">D</text>

  <!-- Row 2: Active SGR setting bands -->
  <rect x="166" y="158" width="524" height="38" rx="6" fill="#F27A9B" fill-opacity="0.16" stroke="#F27A9B" stroke-width="1.3"/>
  <text x="216" y="182" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">red</text>
  <text x="322" y="182" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">red</text>
  <text x="428" y="182" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">red</text>
  <text x="534" y="182" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">still red</text>
  <text x="640" y="182" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">red</text>

  <rect x="696" y="158" width="206" height="38" rx="6" fill="#1E2437" stroke="#8C93BA" stroke-width="1.2"/>
  <text x="746" y="182" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">default</text>
  <text x="852" y="182" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">default</text>

  <!-- Row 3: Action -->
  <text x="216" y="240" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">set red</text>
  <text x="322" y="240" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">draw</text>
  <text x="428" y="240" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">draw</text>
  <text x="534" y="240" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">move +3</text>
  <text x="640" y="240" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">draw</text>
  <text x="746" y="240" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">reset</text>
  <text x="852" y="240" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">draw</text>

  <!-- Row 4: Rendered screen cells -->
  <text x="216" y="298" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">(no output)</text>

  <rect x="290" y="268" width="64" height="36" rx="6" fill="#1E2437" stroke="#F27A9B" stroke-width="1.3"/>
  <text x="322" y="291" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="15" font-weight="700">A</text>
  <text x="322" y="322" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">(red)</text>

  <rect x="396" y="268" width="64" height="36" rx="6" fill="#1E2437" stroke="#F27A9B" stroke-width="1.3"/>
  <text x="428" y="291" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="15" font-weight="700">B</text>
  <text x="428" y="322" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">(red)</text>

  <rect x="492" y="268" width="84" height="36" rx="6" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="534" y="291" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14">. . .</text>
  <text x="534" y="322" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">(skipped)</text>

  <rect x="608" y="268" width="64" height="36" rx="6" fill="#1E2437" stroke="#F27A9B" stroke-width="1.3"/>
  <text x="640" y="291" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="15" font-weight="700">C</text>
  <text x="640" y="322" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">(red)</text>

  <text x="746" y="298" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">(no output)</text>

  <rect x="820" y="268" width="64" height="36" rx="6" fill="#1E2437" stroke="#8C93BA" stroke-width="1.2"/>
  <text x="852" y="291" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="15" font-weight="700">D</text>
  <text x="852" y="322" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">(default)</text>

  <!-- Takeaway bar -->
  <rect x="28" y="358" width="904" height="46" rx="8" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.2"/>
  <text x="48" y="386" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Mental model:</text>
  <text x="156" y="386" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">SGR carries straight through ESC[3C. C draws red 3 columns past B until ESC[0m resets it.</text>
</svg>
```

- [x] Step 2: Run `xmllint --noout public/images/notes/terminal/sgr-state-across-cursor-move.svg`
- [x] Step 3: Run `rsvg-convert public/images/notes/terminal/sgr-state-across-cursor-move.svg -o /tmp/verify-sgr-state-across-cursor-move.png` and inspect `/tmp/verify-sgr-state-across-cursor-move.png` with `read_file` to verify alignment and zero clipped or overlapping text
- [x] Step 4: Commit `public/images/notes/terminal/sgr-state-across-cursor-move.svg`

### Task 3: Create SGR gap merging cost comparison SVG → verify: `xmllint --noout public/images/notes/terminal/sgr-gap-merging-cost.svg` and `rsvg-convert public/images/notes/terminal/sgr-gap-merging-cost.svg -o /tmp/verify-sgr-gap-merging-cost.png` exit 0 and `/tmp/verify-sgr-gap-merging-cost.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/sgr-gap-merging-cost.svg`

- [x] Step 1: Write `public/images/notes/terminal/sgr-gap-merging-cost.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="460" viewBox="0 0 960 460" role="img" aria-label="Comparing Option A cursor move ESC[3C (4 bytes) against Option B gap merge requiring ESC[39m and ESC[31m (10 extra SGR bytes) for row a . . . b">
  <rect x="1" y="1" width="958" height="458" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">why sgr state decides gap merging: jump across default gap vs rewrite it</text>

  <!-- Panel 1: 5-cell row -->
  <rect x="28" y="58" width="904" height="130" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="82" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">One row: 'a' and 'b' changed (red), the three dots between them did not change (default)</text>

  <!-- 5 cells -->
  <rect x="116" y="98" width="136" height="74" rx="8" fill="#1E2437" stroke="#F27A9B" stroke-width="1.4"/>
  <text x="184" y="128" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="18" font-weight="700">a</text>
  <text x="184" y="148" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">fg: red</text>
  <text x="184" y="164" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">changed</text>

  <rect x="264" y="98" width="136" height="74" rx="8" fill="#141A2B" stroke="#2A3150" stroke-width="1.2"/>
  <text x="332" y="128" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="18" font-weight="700">.</text>
  <text x="332" y="148" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">fg: default</text>
  <text x="332" y="164" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">unchanged</text>

  <rect x="412" y="98" width="136" height="74" rx="8" fill="#141A2B" stroke="#2A3150" stroke-width="1.2"/>
  <text x="480" y="128" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="18" font-weight="700">.</text>
  <text x="480" y="148" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">fg: default</text>
  <text x="480" y="164" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">unchanged</text>

  <rect x="560" y="98" width="136" height="74" rx="8" fill="#141A2B" stroke="#2A3150" stroke-width="1.2"/>
  <text x="628" y="128" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="18" font-weight="700">.</text>
  <text x="628" y="148" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">fg: default</text>
  <text x="628" y="164" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">unchanged</text>

  <rect x="708" y="98" width="136" height="74" rx="8" fill="#1E2437" stroke="#F27A9B" stroke-width="1.4"/>
  <text x="776" y="128" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="18" font-weight="700">b</text>
  <text x="776" y="148" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">fg: red</text>
  <text x="776" y="164" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">changed</text>

  <!-- Panel 2: Option A vs Option B -->
  <!-- Left Card: Option A (Move) -->
  <rect x="28" y="202" width="442" height="184" rx="10" fill="#0F1422" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="46" y="228" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">Option A: Move over the gap</text>
  <rect x="336" y="210" width="116" height="24" rx="5" fill="#8BD5A8" fill-opacity="0.18" stroke="#8BD5A8" stroke-width="1"/>
  <text x="394" y="226" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">4B gap (wins)</text>

  <!-- Stream boxes Option A -->
  <rect x="46" y="246" width="52" height="36" rx="6" fill="#1E2437" stroke="#F27A9B" stroke-width="1.2"/>
  <text x="72" y="269" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">a</text>

  <rect x="110" y="246" width="128" height="36" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.3"/>
  <text x="174" y="269" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">ESC[3C (4B)</text>

  <rect x="250" y="246" width="52" height="36" rx="6" fill="#1E2437" stroke="#F27A9B" stroke-width="1.2"/>
  <text x="276" y="269" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">b</text>

  <text x="46" y="308" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">Active SGR stays red across the jump</text>
  <text x="46" y="332" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">Extra SGR bytes needed: 0</text>
  <text x="46" y="356" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Gap cost: 4 bytes (6 bytes including a and b)</text>

  <!-- Right Card: Option B (Merge) -->
  <rect x="490" y="202" width="442" height="184" rx="10" fill="#0F1422" stroke="#F27A9B" stroke-width="1.3"/>
  <text x="508" y="228" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">Option B: Merge and rewrite gap</text>
  <rect x="814" y="210" width="100" height="24" rx="5" fill="#F27A9B" fill-opacity="0.18" stroke="#F27A9B" stroke-width="1"/>
  <text x="864" y="226" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">13B gap</text>

  <!-- Stream boxes Option B -->
  <rect x="508" y="246" width="38" height="36" rx="6" fill="#1E2437" stroke="#F27A9B" stroke-width="1.2"/>
  <text x="527" y="269" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">a</text>

  <rect x="554" y="246" width="108" height="36" rx="6" fill="#1E2437" stroke="#F2C47E" stroke-width="1.3"/>
  <text x="608" y="269" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">ESC[39m 5B</text>

  <rect x="670" y="246" width="82" height="36" rx="6" fill="#141A2B" stroke="#8C93BA" stroke-width="1.2"/>
  <text x="711" y="269" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">... 3B</text>

  <rect x="760" y="246" width="108" height="36" rx="6" fill="#1E2437" stroke="#F2C47E" stroke-width="1.3"/>
  <text x="814" y="269" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">ESC[31m 5B</text>

  <rect x="876" y="246" width="38" height="36" rx="6" fill="#1E2437" stroke="#F27A9B" stroke-width="1.2"/>
  <text x="895" y="269" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">b</text>

  <text x="508" y="308" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">Setting is red, so dots need default first</text>
  <text x="508" y="332" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">Extra SGR bytes alone: 10 B (5 B + 5 B)</text>
  <text x="508" y="356" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Gap cost: 13 bytes (15 bytes including a and b)</text>

  <!-- Footer rule -->
  <rect x="28" y="400" width="904" height="46" rx="8" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="48" y="428" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Rule:</text>
  <text x="96" y="428" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">Merging only pays off when gap cells match the active SGR (all red -> "..." is 3B vs 4B move).</text>
</svg>
```

- [x] Step 2: Run `xmllint --noout public/images/notes/terminal/sgr-gap-merging-cost.svg`
- [x] Step 3: Run `rsvg-convert public/images/notes/terminal/sgr-gap-merging-cost.svg -o /tmp/verify-sgr-gap-merging-cost.png` and inspect `/tmp/verify-sgr-gap-merging-cost.png` with `read_file` to verify alignment and zero clipped or overlapping text
- [x] Step 4: Commit `public/images/notes/terminal/sgr-gap-merging-cost.svg`

### Task 4: Create libterm span grouping and SGR cache SVG → verify: `xmllint --noout public/images/notes/terminal/libterm-sgr-span-cache.svg` and `rsvg-convert public/images/notes/terminal/libterm-sgr-span-cache.svg -o /tmp/verify-libterm-sgr-span-cache.png` exit 0 and `/tmp/verify-libterm-sgr-span-cache.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/libterm-sgr-span-cache.svg`

- [x] Step 1: Write `public/images/notes/terminal/libterm-sgr-span-cache.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="480" viewBox="0 0 960 480" role="img" aria-label="Tracing lt__render_run splitting R R B B into two spans against the SGR cache, plus lt__emit_sgr delta reset rules and 0xFFFFFFFF unknown sentinel">
  <defs>
    <marker id="arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#8C93BA"/>
    </marker>
  </defs>

  <rect x="1" y="1" width="958" height="478" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">how libterm avoids sgr: span grouping, cache lookup, delta emission, and sentinel</text>

  <!-- Panel 1: lt__render_run span trace -->
  <rect x="28" y="58" width="904" height="256" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="82" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">1. Tracing lt__render_run on 4-cell run R R B B (cache starts with cur_fg = red)</text>

  <!-- Flow row: Initial cache -> Span 1 -> Span 2 -> Output -->
  <rect x="46" y="96" width="166" height="54" rx="8" fill="#1E2437" stroke="#F27A9B" stroke-width="1.3"/>
  <text x="129" y="118" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">initial lt__g cache</text>
  <text x="129" y="138" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">cur_fg = red</text>

  <line x1="214" y1="123" x2="240" y2="123" stroke="#8C93BA" stroke-width="1.6" marker-end="url(#arrow-muted)"/>

  <rect x="246" y="96" width="194" height="54" rx="8" fill="#141A2B" stroke="#F27A9B" stroke-width="1.3"/>
  <text x="343" y="114" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Span 1 (cells 0-1)</text>
  <rect x="286" y="121" width="48" height="22" rx="4" fill="#1E2437" stroke="#F27A9B" stroke-width="1"/>
  <text x="310" y="137" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">R</text>
  <rect x="352" y="121" width="48" height="22" rx="4" fill="#1E2437" stroke="#F27A9B" stroke-width="1"/>
  <text x="376" y="137" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">R</text>

  <line x1="442" y1="123" x2="468" y2="123" stroke="#8C93BA" stroke-width="1.6" marker-end="url(#arrow-muted)"/>

  <rect x="474" y="96" width="194" height="54" rx="8" fill="#141A2B" stroke="#7AA2F7" stroke-width="1.3"/>
  <text x="571" y="114" text-anchor="middle" fill="#7AA2F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Span 2 (cells 2-3)</text>
  <rect x="514" y="121" width="48" height="22" rx="4" fill="#1E2437" stroke="#7AA2F7" stroke-width="1"/>
  <text x="538" y="137" text-anchor="middle" fill="#7AA2F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">B</text>
  <rect x="580" y="121" width="48" height="22" rx="4" fill="#1E2437" stroke="#7AA2F7" stroke-width="1"/>
  <text x="604" y="137" text-anchor="middle" fill="#7AA2F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">B</text>

  <line x1="670" y1="123" x2="696" y2="123" stroke="#8C93BA" stroke-width="1.6" marker-end="url(#arrow-muted)"/>

  <rect x="702" y="96" width="212" height="54" rx="8" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.4"/>
  <text x="808" y="118" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">emitted stream</text>
  <text x="808" y="138" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">R R ESC[34m B B</text>

  <!-- Pass table header -->
  <text x="58" y="176" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Pass</text>
  <text x="116" y="176" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Span</text>
  <text x="234" y="176" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">(1) Cache match?</text>
  <text x="456" y="176" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">(2) Sends SGR</text>
  <text x="640" y="176" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">(3) Cache</text>
  <text x="774" y="176" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">(5) Writes</text>

  <!-- Pass 1 row -->
  <rect x="46" y="186" width="868" height="42" rx="6" fill="#141A2B" stroke="#2A3150" stroke-width="1"/>
  <text x="58" y="212" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">1</text>
  <text x="116" y="212" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">cells 0-1</text>
  <text x="234" y="212" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">red == red (HIT)</text>
  <text x="456" y="212" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">nothing (0 B)</text>
  <text x="640" y="212" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">red</text>
  <text x="774" y="212" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">R R</text>

  <!-- Pass 2 row -->
  <rect x="46" y="236" width="868" height="42" rx="6" fill="#141A2B" stroke="#2A3150" stroke-width="1"/>
  <text x="58" y="262" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">2</text>
  <text x="116" y="262" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">cells 2-3</text>
  <text x="234" y="262" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">blue != red (MISS)</text>
  <text x="456" y="262" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">ESC[34m (5 B)</text>
  <text x="640" y="262" fill="#7AA2F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">blue</text>
  <text x="774" y="262" fill="#7AA2F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">B B</text>

  <text x="46" y="301" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Result: one SGR sequence for four cells (0 SGR on span 1, 1 SGR on span 2).</text>

  <!-- Panel 2: Side-by-side detail cards -->
  <rect x="28" y="328" width="442" height="134" rx="10" fill="#0F1422" stroke="#38BDF8" stroke-width="1.3"/>
  <text x="46" y="354" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">2. Inside lt__emit_sgr (sgr.c:97)</text>
  <text x="46" y="380" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Delta emission: sends only changed fields</text>
  <text x="46" y="401" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Only fg changed -> sends ESC[34m, skips bg/attrs</text>
  <text x="46" y="424" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Exception: turning an attribute OFF (bold -> plain)</text>
  <text x="46" y="445" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">sends 0 (reset) first, then re-emits active style</text>

  <rect x="490" y="328" width="442" height="134" rx="10" fill="#0F1422" stroke="#B49CF5" stroke-width="1.3"/>
  <text x="508" y="354" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">3. Unknown cache sentinel (0xFFFFFFFF)</text>
  <text x="508" y="380" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Set after lt_invalidate and lt__present_abort</text>
  <text x="508" y="401" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Impossible color value means "terminal state unknown"</text>
  <text x="508" y="424" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Forces the very first span to emit clean SGR</text>
  <text x="508" y="445" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Same pattern as cur_x = -1 for the cursor cache</text>
</svg>
```

- [x] Step 2: Run `xmllint --noout public/images/notes/terminal/libterm-sgr-span-cache.svg`
- [x] Step 3: Run `rsvg-convert public/images/notes/terminal/libterm-sgr-span-cache.svg -o /tmp/verify-libterm-sgr-span-cache.png` and inspect `/tmp/verify-libterm-sgr-span-cache.png` with `read_file` to verify alignment and zero clipped or overlapping text
- [x] Step 4: Commit `public/images/notes/terminal/libterm-sgr-span-cache.svg`

### Task 5: Write Escape Sequence [Part 4] blog post embedding all four SVGs → verify: `npm run build && npm test && npm run size` exit 0 and `grep -c '/images/notes/terminal/.*\.svg' src/content/notes/terminal/05-escape-sequence-part-4.md` is at least 4

**Blocked by:** Task 1, Task 2, Task 3, Task 4

**Files:**
- Create: `src/content/notes/terminal/05-escape-sequence-part-4.md`

- [x] Step 1: Write `src/content/notes/terminal/05-escape-sequence-part-4.md`:

```markdown
---
title: "Escape Sequence [Part 4]"
date: 2026-12-01
tag: ["terminal", "libterm", "c"]
summary: "How SGR color codes (ESC[...m) work, why color state persists across cursor moves and gates gap merging, and how libterm avoids redundant SGR with spans and a color cache."
part: 5
draft: true
---

In the previous part, we tracked the terminal's cursor position so we could pick the shortest movement command among CUP, CHA, and CUF, and we saw a preview of gap merging where rewriting untouched cells between two changes can sometimes beat jumping over them. Rewriting untouched cells is only safe when the colors and text attributes currently active on the terminal match what those cells should display. In this part, we look at SGR color codes (`ESC[...m`), trace how SGR state persists across cursor moves, measure why color mismatches can make gap merging far more expensive than a cursor jump, and walk through how [libterm](https://github.com/rizukirr/libterm) avoids sending redundant SGR sequences using spans and a second terminal state cache.

## Three rules to keep in mind

Before reading any C code, it helps to hold onto the mental model of how colors travel through the terminal byte stream. Most of `libterm`'s color code exists to avoid emitting SGR, and that logic only makes sense once SGR state is clear.

1. SGR is a persistent drawing setting, not a property attached to a single cell. Sending `ESC[31m` does not color anything by itself. It tells the terminal to draw in red from this point onward, so every character that arrives after it comes out red until another SGR changes the setting.
2. Cursor moves do not change the SGR state. After moving the cursor anywhere on screen, the next character is still drawn in whatever foreground, background, and attributes were last set.
3. `libterm` keeps a record of the last colors it sent in `lt__g.cur_fg`, `cur_bg`, and `cur_attrs`, and it only emits SGR when a cell needs something different. This is the second terminal state cache, sitting right beside the cursor position cache.

| Term | Meaning |
|---|---|
| SGR (Select Graphic Rendition) | The CSI sequence `ESC[ params m`, using the same CSI shape from Part 2 with final byte `m` |
| Foreground (`fg`) | The color of the character glyph itself |
| Background (`bg`) | The color of the cell behind the character |
| Attribute | A text style flag such as bold, dim, italic, underline, reverse, or strike |
| Default color | Whatever foreground or background color the user's terminal theme defines, rather than a fixed color like black |
| SGR cache | The fields `cur_fg`, `cur_bg`, and `cur_attrs` in `lt__g` that record the active colors on the terminal right now |

## SGR codes and color mode byte costs

Every SGR command starts with the two-byte CSI introducer `ESC[` (`0x1B 0x5B`), carries zero or more semicolon-separated numeric parameters written as ASCII digits, and ends with the final byte `m` (`0x6D`).

| Code | Meaning | Code | Meaning |
|---|---|---|---|
| `0` | Reset all colors and attributes to default | `30-37` | Foreground: black, red, green, yellow, blue, magenta, cyan, white |
| `1` | Bold | `39` | Foreground: default |
| `2` | Dim | `40-47` | Background: same 8 colors |
| `3` | Italic | `49` | Background: default |
| `4` | Underline | `38;5;n` | Foreground: color `n` from the 256-color palette |
| `7` | Reverse video | `48;5;n` | Background: color `n` from the 256-color palette |
| `9` | Strikethrough | `38;2;r;g;b` | Foreground: 24-bit truecolor RGB |
| | | `48;2;r;g;b` | Background: 24-bit truecolor RGB |

You can combine several codes in one sequence by separating them with semicolons. The terminal applies each parameter from left to right. For example, `ESC[1;31;44m` turns bold on (`1`), sets the foreground to red (`31`), and sets the background to blue (`44`), so every character printed afterward appears as bold red text on a blue background.

Different color modes carry very different byte costs. All three of these sequences set a red foreground:

| Sequence | Bytes | Color mode |
|---|---:|---|
| `ESC[31m` | 5 | 8-color ANSI |
| `ESC[38;5;196m` | 11 | 256-color palette |
| `ESC[38;2;255;0;0m` | 17 | 24-bit truecolor RGB |

<img width="960" height="440" alt="Breakdown of SGR sequence ESC[1;31;44m applied left to right and byte cost comparison of 8-color (5 bytes), 256-color (11 bytes), and truecolor (17 bytes) red foreground codes." src="/images/notes/terminal/sgr-sequence-and-color-costs.svg" loading="lazy" decoding="async" />

In truecolor mode, a single foreground change costs 17 bytes. Compare that with a relative cursor move like `ESC[3C` at 4 bytes: one truecolor switch costs more than three cursor moves combined. That ratio matters directly when deciding whether to merge a gap or jump over it.

## SGR state persists across cursor moves

Because SGR is a modal setting in the terminal emulator, moving the cursor does not reset or alter it. Trace this stream from left to right:

```text
ESC[31m   A   B   ESC[3C   C   ESC[0m   D
```

1. `ESC[31m` sets the active foreground to red and draws nothing.
2. `A` and `B` draw in red at consecutive columns.
3. `ESC[3C` moves the cursor three columns to the right while leaving the skipped cells untouched and leaving the active SGR setting at red.
4. `C` draws in red, even though it sits three columns past `B`.
5. `ESC[0m` resets all attributes and colors back to the terminal default.
6. `D` draws in the default color.

<img width="960" height="420" alt="Stream timeline of ESC[31m A B ESC[3C C ESC[0m D showing active red SGR state passing straight through the 3-column cursor move so C draws in red until ESC[0m resets to default." src="/images/notes/terminal/sgr-state-across-cursor-move.svg" loading="lazy" decoding="async" />

Keep that stream timeline in mind. Cursor positioning commands move the write head, while SGR commands change the ink loaded into it. Jumping across columns never washes the ink away.

## Why SGR state decides gap merging

Now apply that rule to a real rendering decision on one row. Suppose `a` and `b` both changed and should be drawn in red, while the three dots between them did not change and are already on screen in the default color:

```text
cells:   a    .       .       .       b
colors: red  default default default red
```

We have two ways to get from `a` to `b`:

| Strategy | Bytes emitted for the gap | Extra SGR bytes | Gap total |
|---|---|---:|---:|
| Option A: cursor move | `ESC[3C` | 0 | 4 bytes |
| Option B: merge and rewrite | `ESC[39m` + `...` + `ESC[31m` | 10 | 13 bytes |

Under Option A, we draw `a`, jump over the three unchanged cells with `ESC[3C` (4 bytes), and draw `b`. Because the cursor move leaves the active SGR state at red, `b` already has the exact color it needs and no SGR sequence is required.

Under Option B, we try to avoid the cursor move by rewriting the three dots between `a` and `b`. The problem is that the active setting after drawing `a` is red, while those dots must appear in the default color. To preserve them accurately, we have to emit `ESC[39m` (5 bytes) before the dots and `ESC[31m` (5 bytes) before `b`, adding 10 bytes of SGR on top of the 3 character bytes. That turns a 4-byte move into 13 bytes, and in truecolor mode the penalty is far worse.

<img width="960" height="460" alt="Comparison on row a . . . b between Option A jumping across the default gap with ESC[3C (4 bytes) and Option B merging and rewriting the gap with ESC[39m and ESC[31m (13 bytes total, 10 extra SGR bytes)." src="/images/notes/terminal/sgr-gap-merging-cost.svg" loading="lazy" decoding="async" />

Merging only pays off when the gap's cells already match the SGR state in effect. If those three dots were also red, rewriting them would cost 3 bytes with zero SGR changes, beating the 4-byte `ESC[3C` move. When the gap colors differ, jumping across the gap is cheaper and keeps the active SGR intact for `b`.

## How libterm avoids sending SGR

In `libterm`, `lt__render_run` (`src/shared/sgr.c:253`) renders one contiguous run of changed cells. Rather than emitting SGR before every cell, it splits the run into spans: back-to-back cells that share the exact same foreground, background, and attributes. It emits SGR only at the start of a span, and only when that span differs from the cached terminal state.

Here is the core loop stripped down to its essential steps:

```c
while (i < count) {
  span_fg    = cells[i].fg & (LT__COLOR_MASK | LT_HI_BLACK);
  span_bg    = cells[i].bg & (LT__COLOR_MASK | LT_HI_BLACK);
  span_attrs = cells[i].fg & LT__ATTR_MASK;     /* attrs live in the top bits of fg */

  if (span_fg != lt__g.cur_fg || span_bg != lt__g.cur_bg ||
      span_attrs != lt__g.cur_attrs) {          /* (1) differs from the cache? */
    lt__emit_sgr(span_fg, span_bg, span_attrs); /* (2) send SGR */
    lt__g.cur_fg = span_fg;                     /* (3) update the cache */
    lt__g.cur_bg = span_bg;
    lt__g.cur_attrs = span_attrs;
  }

  j = i + 1;                                    /* (4) extend the span while colors match */
  while (j < count && /* same fg, bg, attrs as cells[i] */)
    j++;

  /* (5) write the characters of cells[i..j-1], no SGR between them */
  i = j;
}
```

Notice how `cells[i].fg` packs the attribute flags into its top bits (`LT__ATTR_MASK`) while the color bits are masked out with `LT__COLOR_MASK | LT_HI_BLACK`. Separating them lets the loop compare `span_fg`, `span_bg`, and `span_attrs` cleanly against the three cached fields in `lt__g`.

Trace that loop with concrete values. Take a 4-cell run `R R B B`, where `R` is red on default, `B` is blue on default, and the cache already holds `cur_fg = red`:

| Pass | `i` | Span | (1) Cache match? | (2) Sends | Cache after | (5) Writes |
|---:|---:|---|---|---|---|---|
| 1 | 0 | cells 0-1 | `red == red`, yes | nothing | red | `R R` |
| 2 | 2 | cells 2-3 | `blue != red`, no | `ESC[34m` (5 B) | blue | `B B` |

The emitted stream is `R R ESC[34m B B`: just one SGR sequence for all four cells.

<img width="960" height="480" alt="Trace of lt__render_run splitting R R B B into Span 1 (cache hit, no SGR) and Span 2 (cache miss, emits ESC[34m), alongside lt__emit_sgr delta and reset rules and the 0xFFFFFFFF unknown cache sentinel." src="/images/notes/terminal/libterm-sgr-span-cache.svg" loading="lazy" decoding="async" />

### Delta emission inside `lt__emit_sgr`

Inside `lt__emit_sgr` (`sgr.c:97`), `libterm` trims bytes one step further by emitting only the fields that actually changed. If only the foreground changed from red to blue while the background and attributes stayed identical, it sends `ESC[34m` rather than re-sending the foreground, background, and every attribute.

There is one deliberate exception: when an attribute turns off (for example, switching from bold back to non-bold), `lt__emit_sgr` emits `0` (reset) first and then sets the desired foreground, background, and remaining attributes again. Resetting first is simpler and less error-prone than tracking the separate "off" code for every individual attribute (`22`, `23`, `24`, `27`, `29`).

### The `0xFFFFFFFF` unknown sentinel

After `lt_invalidate` or `lt__present_abort`, `libterm` cannot assume anything about what colors the terminal currently has loaded. It sets `cur_fg`, `cur_bg`, and `cur_attrs` to `0xFFFFFFFF`, a sentinel value that no valid color or attribute mask can match. That guarantees the very first span fails the cache comparison in step (1) and emits a clean SGR sequence. It is the exact same invalidation pattern as setting `cur_x = -1` for the cursor position cache in the previous part.

## Challenge yourself

Work through these three short checks before moving on to gap merging in detail:

1. Repeat the `a . . . b` comparison from above, except `a` and `b` use truecolor red (`ESC[38;2;255;0;0m`, 17 bytes) while the three dots use default foreground (`ESC[39m`, 5 bytes). How many total bytes does Option B spend on the gap compared to `ESC[3C` (4 bytes)?
2. Trace `lt__render_run` on the same 4-cell run `R R B B`, but assume `lt_invalidate` just ran so `cur_fg = 0xFFFFFFFF`. What exact bytes does the loop emit now?
3. Suppose `cur_fg = red`, `cur_bg = blue`, and `cur_attrs = bold`. The next span wants plain red on blue (`cur_attrs = 0`). Using the exception inside `lt__emit_sgr`, what sequence does `libterm` send?

## Putting it all together

SGR (`ESC[...m`) sets the colors and text attributes for everything drawn after it, and cursor movement commands leave that setting untouched. To keep output compact, `libterm` maintains a second state cache (`cur_fg`, `cur_bg`, `cur_attrs`), groups identically styled cells into spans in `lt__render_run`, emits only changed fields in `lt__emit_sgr`, and resets the cache to `0xFFFFFFFF` whenever terminal state becomes unknown.

For gap merging, the rule is now concrete: when the cursor jumps over unchanged cells, their colors do not matter. When you rewrite the gap instead, their colors matter immediately, because every rewritten cell inherits whatever SGR setting is active in the stream. Keep the stream timeline diagram in mind as we bring cursor moves and SGR together in the next part.

## Further reading

- [XTerm Control Sequences](https://invisible-island.net/xterm/ctlseqs/ctlseqs.html): look for `CSI Pm m` (Character Attributes, SGR)
- [ECMA-48: Control Functions for Coded Character Sets](https://ecma-international.org/publications-and-standards/standards/ecma-48/): section 8.3.117 defining Select Graphic Rendition
```

- [x] Step 2: Verify all four SVG `<img>` paths exist under `public/` and match their SVG `width` and `height` attributes, and confirm `grep -c '/images/notes/terminal/.*\.svg' src/content/notes/terminal/05-escape-sequence-part-4.md` is at least 4
- [x] Step 3: Run `npm run build`
- [x] Step 4: Run `npm test`
- [x] Step 5: Run `npm run size`
- [x] Step 6: Commit `src/content/notes/terminal/05-escape-sequence-part-4.md`
