# terminal-part-3-visuals: Implementation Plan

**Spec:** docs/specs/2026-11-28-terminal-part-3-visuals-design.md
**Goal:** Add an introduction paragraph, fix the cover image filename, and replace the seven major ASCII diagrams in `src/content/notes/terminal/03-escape-sequence-part-2.md` with seven dark-theme SVG diagrams matching Parts 1 and 2.
**Architecture:** Seven independent 960px-wide SVG files live under `public/images/notes/terminal/` using the Part 1/Part 2 terminal window chrome, `JetBrains Mono` typography, `tokens.css` palette, and explicit `x` coordinates for aligned columns. `src/content/notes/terminal/03-escape-sequence-part-2.md` embeds them via lazy `<img>` tags without touching Astro layouts, CSS, or other articles.

## Global constraints

- Zero new runtime or dev dependencies.
- Reuse the exact visual language of Part 1 and Part 2 SVGs (`public/images/notes/terminal/*.svg`) and `src/styles/tokens.css`.
- Use explicit `x` coordinates for aligned columns inside SVG `<text>` elements instead of consecutive spaces.
- Embed SVGs via lazy `<img>` tags so HTML size stays inside the 30KB gzipped budget enforced by `scripts/size.mjs`.
- Run limits: at most 3 verify rounds, at most $0 on paid runs.

### Task 1: Create CSI three-part structure SVG → verify: `xmllint --noout public/images/notes/terminal/csi-three-part-structure.svg` and `rsvg-convert public/images/notes/terminal/csi-three-part-structure.svg -o /tmp/csi-three-part-structure.png` exit 0 and `/tmp/csi-three-part-structure.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/csi-three-part-structure.svg`

- [x] Step 1: Write `public/images/notes/terminal/csi-three-part-structure.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="420" viewBox="0 0 960 420" role="img" aria-label="Three-part structure of CSI sequence ESC[10;6H showing introducer, parameters, final byte, and CSI byte value ranges">
  <rect x="1" y="1" width="958" height="418" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">structure of a csi sequence: introducer, parameters, final byte, and byte ranges</text>

  <!-- Panel 1: ESC[10;6H 3-part breakdown -->
  <rect x="28" y="60" width="904" height="184" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="84" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">1. Breaking down ESC [ 1 0 ; 6 H (move cursor to row 10, column 6)</text>

  <!-- Introducer group (2 bytes) -->
  <rect x="46" y="102" width="160" height="122" rx="8" fill="#141A2B" stroke="#F2C47E" stroke-width="1.2"/>
  <rect x="60" y="116" width="60" height="50" rx="6" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="90" y="137" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">1B</text>
  <text x="90" y="156" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">ESC</text>
  <rect x="132" y="116" width="60" height="50" rx="6" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="162" y="137" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">5B</text>
  <text x="162" y="156" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">[</text>
  <text x="126" y="190" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Introducer (CSI)</text>
  <text x="126" y="209" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">2 bytes</text>

  <!-- Parameters group (4 bytes) -->
  <rect x="222" y="102" width="320" height="122" rx="8" fill="#141A2B" stroke="#38BDF8" stroke-width="1.2"/>
  <rect x="236" y="116" width="64" height="50" rx="6" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="268" y="137" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">31</text>
  <text x="268" y="156" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">'1'</text>
  <rect x="312" y="116" width="64" height="50" rx="6" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="344" y="137" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">30</text>
  <text x="344" y="156" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">'0'</text>
  <rect x="388" y="116" width="64" height="50" rx="6" fill="#1E2437" stroke="#2A3150" stroke-width="1.2"/>
  <text x="420" y="137" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">3B</text>
  <text x="420" y="156" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">';'</text>
  <rect x="464" y="116" width="64" height="50" rx="6" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="496" y="137" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">36</text>
  <text x="496" y="156" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">'6'</text>
  <text x="382" y="190" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Parameters ("10;6")</text>
  <text x="382" y="209" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">4 bytes (variable ASCII text)</text>

  <!-- Final byte group (1 byte) -->
  <rect x="558" y="102" width="144" height="122" rx="8" fill="#141A2B" stroke="#B49CF5" stroke-width="1.2"/>
  <rect x="596" y="116" width="68" height="50" rx="6" fill="#1E2437" stroke="#B49CF5" stroke-width="1.2"/>
  <text x="630" y="137" text-anchor="middle" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">48</text>
  <text x="630" y="156" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">'H'</text>
  <text x="630" y="190" text-anchor="middle" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Final byte</text>
  <text x="630" y="209" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">1 byte (CUP)</text>

  <!-- Total summary box -->
  <rect x="718" y="102" width="196" height="122" rx="8" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.2"/>
  <text x="816" y="132" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">Total length</text>
  <text x="816" y="164" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="22" font-weight="700">7 bytes</text>
  <text x="816" y="190" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">2 + 4 + 1 = 7</text>
  <text x="816" y="209" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">indexes 0 through 6</text>

  <!-- Panel 2: CSI Byte Ranges -->
  <rect x="28" y="258" width="904" height="144" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="282" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">2. How the terminal detects where each part belongs: CSI byte ranges</text>

  <rect x="46" y="298" width="276" height="86" rx="8" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="62" y="322" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Parameter bytes (optional)</text>
  <text x="62" y="346" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">0x30 .. 0x3F</text>
  <text x="176" y="346" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">ASCII '0' to '?'</text>
  <text x="62" y="368" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">digits, ';', private '?'</text>

  <rect x="342" y="298" width="276" height="86" rx="8" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="358" y="322" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Intermediate bytes (optional)</text>
  <text x="358" y="346" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">0x20 .. 0x2F</text>
  <text x="472" y="346" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Space to '/'</text>
  <text x="358" y="368" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">rarely needed for basic CUP</text>

  <rect x="638" y="298" width="276" height="86" rx="8" fill="#1E2437" stroke="#B49CF5" stroke-width="1.2"/>
  <text x="654" y="322" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Final byte (required)</text>
  <text x="654" y="346" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">0x40 .. 0x7E</text>
  <text x="768" y="346" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">ASCII '@' to '~'</text>
  <text x="654" y="368" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">ends sequence and executes</text>
</svg>
```

- [x] Step 2: Run `xmllint --noout public/images/notes/terminal/csi-three-part-structure.svg && rsvg-convert public/images/notes/terminal/csi-three-part-structure.svg -o /tmp/csi-three-part-structure.png`
- [x] Step 3: Read `/tmp/csi-three-part-structure.png` to confirm alignment and zero overlaps, adjust if needed, and re-run Step 2.
- [x] Step 4: Commit `public/images/notes/terminal/csi-three-part-structure.svg`.

### Task 2: Create CUP coordinate grid SVG → verify: `xmllint --noout public/images/notes/terminal/cup-coordinate-grid.svg` and `rsvg-convert public/images/notes/terminal/cup-coordinate-grid.svg -o /tmp/cup-coordinate-grid.png` exit 0 and `/tmp/cup-coordinate-grid.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/cup-coordinate-grid.svg`

- [x] Step 1: Write `public/images/notes/terminal/cup-coordinate-grid.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="450" viewBox="0 0 960 450" role="img" aria-label="10 by 6 terminal grid showing 1-based cursor coordinates at row 10 column 6 mapped from C zero-based coordinates x=5 y=9 into ESC[10;6H">
  <defs>
    <marker id="arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8"/>
    </marker>
  </defs>

  <rect x="1" y="1" width="958" height="448" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">cursor position (cup): 1-based terminal grid vs 0-based c coordinates</text>

  <!-- Left panel: 10x6 terminal grid -->
  <rect x="28" y="60" width="500" height="372" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="84" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">Terminal screen (1-based: row 1..10, col 1..6)</text>

  <!-- Column headers -->
  <text x="150" y="108" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">1</text>
  <text x="212" y="108" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">2</text>
  <text x="274" y="108" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">3</text>
  <text x="336" y="108" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">4</text>
  <text x="398" y="108" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">5</text>
  <text x="460" y="108" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">6</text>

  <!-- Grid frame -->
  <rect x="116" y="116" width="380" height="296" rx="6" fill="#0B0F19" stroke="#2A3150" stroke-width="1.2"/>

  <!-- Row labels -->
  <text x="104" y="136" text-anchor="end" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Row 1</text>
  <text x="104" y="165" text-anchor="end" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Row 2</text>
  <text x="104" y="194" text-anchor="end" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Row 3</text>
  <text x="104" y="223" text-anchor="end" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Row 4</text>
  <text x="104" y="252" text-anchor="end" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Row 5</text>
  <text x="104" y="281" text-anchor="end" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Row 6</text>
  <text x="104" y="310" text-anchor="end" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Row 7</text>
  <text x="104" y="339" text-anchor="end" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Row 8</text>
  <text x="104" y="368" text-anchor="end" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Row 9</text>
  <text x="104" y="397" text-anchor="end" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Row 10</text>

  <!-- Subtle column highlight on Col 6 and Row 10 -->
  <rect x="432" y="118" width="56" height="292" fill="#38BDF8" fill-opacity="0.06"/>
  <rect x="118" y="378" width="376" height="32" fill="#F2C47E" fill-opacity="0.06"/>

  <!-- Dots rows 1..9 -->
  <g fill="#2A3150" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" text-anchor="middle">
    <text x="150" y="136">.</text><text x="212" y="136">.</text><text x="274" y="136">.</text><text x="336" y="136">.</text><text x="398" y="136">.</text><text x="460" y="136">.</text>
    <text x="150" y="165">.</text><text x="212" y="165">.</text><text x="274" y="165">.</text><text x="336" y="165">.</text><text x="398" y="165">.</text><text x="460" y="165">.</text>
    <text x="150" y="194">.</text><text x="212" y="194">.</text><text x="274" y="194">.</text><text x="336" y="194">.</text><text x="398" y="194">.</text><text x="460" y="194">.</text>
    <text x="150" y="223">.</text><text x="212" y="223">.</text><text x="274" y="223">.</text><text x="336" y="223">.</text><text x="398" y="223">.</text><text x="460" y="223">.</text>
    <text x="150" y="252">.</text><text x="212" y="252">.</text><text x="274" y="252">.</text><text x="336" y="252">.</text><text x="398" y="252">.</text><text x="460" y="252">.</text>
    <text x="150" y="281">.</text><text x="212" y="281">.</text><text x="274" y="281">.</text><text x="336" y="281">.</text><text x="398" y="281">.</text><text x="460" y="281">.</text>
    <text x="150" y="310">.</text><text x="212" y="310">.</text><text x="274" y="310">.</text><text x="336" y="310">.</text><text x="398" y="310">.</text><text x="460" y="310">.</text>
    <text x="150" y="339">.</text><text x="212" y="339">.</text><text x="274" y="339">.</text><text x="336" y="339">.</text><text x="398" y="339">.</text><text x="460" y="339">.</text>
    <text x="150" y="368">.</text><text x="212" y="368">.</text><text x="274" y="368">.</text><text x="336" y="368">.</text><text x="398" y="368">.</text><text x="460" y="368">.</text>
    <text x="150" y="397">.</text><text x="212" y="397">.</text><text x="274" y="397">.</text><text x="336" y="397">.</text><text x="398" y="397">.</text>
  </g>

  <!-- Active cursor cell (Row 10, Col 6) -->
  <rect x="438" y="381" width="44" height="24" rx="4" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.8"/>
  <rect x="454" y="386" width="12" height="14" rx="1" fill="#8BD5A8"/>

  <!-- Right panel: 0-based C to 1-based CUP conversion -->
  <rect x="546" y="60" width="386" height="372" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="564" y="84" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">Mapping C coordinates to CUP</text>

  <!-- Card 1: C zero-based -->
  <rect x="564" y="102" width="350" height="82" rx="8" fill="#1E2437" stroke="#B49CF5" stroke-width="1.2"/>
  <text x="580" y="124" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">1. Application (0-based)</text>
  <text x="580" y="148" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">int x = 5;</text>
  <text x="700" y="148" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">column index (0..5)</text>
  <text x="580" y="168" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">int y = 9;</text>
  <text x="700" y="168" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">row index (0..9)</text>

  <line x1="739" y1="184" x2="739" y2="210" stroke="#38BDF8" stroke-width="2" marker-end="url(#arrow-cyan)"/>

  <!-- Card 2: +1 and swap order -->
  <rect x="564" y="216" width="350" height="82" rx="8" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="580" y="238" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">2. Add 1 and put row first (y before x)</text>
  <text x="580" y="262" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">row = y + 1 = 10</text>
  <text x="738" y="262" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">first param</text>
  <text x="580" y="282" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">col = x + 1 = 6</text>
  <text x="738" y="282" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">second param</text>

  <line x1="739" y1="298" x2="739" y2="324" stroke="#38BDF8" stroke-width="2" marker-end="url(#arrow-cyan)"/>

  <!-- Card 3: Output sequence -->
  <rect x="564" y="330" width="350" height="84" rx="8" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="580" y="352" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">3. Emitted CUP sequence</text>
  <text x="580" y="378" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">ESC [ 10 ; 6 H</text>
  <text x="738" y="378" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">7 bytes</text>
  <text x="580" y="400" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Hex: 1B 5B 31 30 3B 36 48</text>
</svg>
```

- [x] Step 2: Run `xmllint --noout public/images/notes/terminal/cup-coordinate-grid.svg && rsvg-convert public/images/notes/terminal/cup-coordinate-grid.svg -o /tmp/cup-coordinate-grid.png`
- [x] Step 3: Read `/tmp/cup-coordinate-grid.png` to confirm alignment and zero overlaps, adjust if needed, and re-run Step 2.
- [x] Step 4: Commit `public/images/notes/terminal/cup-coordinate-grid.svg`.

### Task 3: Create reserve-write-commit buffer SVG → verify: `xmllint --noout public/images/notes/terminal/reserve-write-commit.svg` and `rsvg-convert public/images/notes/terminal/reserve-write-commit.svg -o /tmp/reserve-write-commit.png` exit 0 and `/tmp/reserve-write-commit.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/reserve-write-commit.svg`

- [x] Step 1: Write `public/images/notes/terminal/reserve-write-commit.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="440" viewBox="0 0 960 440" role="img" aria-label="Reserve 24 bytes for maximum CUP length, write 7 bytes of ESC[10;6H directly into the buffer, and commit 7 bytes leaving 17 bytes reusable">
  <rect x="1" y="1" width="958" height="438" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">reserve, write, and commit: variable-length csi commands with zero extra copy</text>

  <!-- Panel 1: 24-byte worst-case budget -->
  <rect x="28" y="60" width="904" height="114" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="84" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">1. Worst-case CUP capacity for 32-bit unsigned coordinates: 24 bytes</text>

  <rect x="46" y="100" width="96" height="48" rx="6" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="94" y="121" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">CSI</text>
  <text x="94" y="139" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">2B</text>

  <rect x="150" y="100" width="240" height="48" rx="6" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="270" y="121" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Row digits (0..4294967295)</text>
  <text x="270" y="139" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">up to 10B</text>

  <rect x="398" y="100" width="66" height="48" rx="6" fill="#1E2437" stroke="#2A3150" stroke-width="1.2"/>
  <text x="431" y="121" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">';'</text>
  <text x="431" y="139" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">1B</text>

  <rect x="472" y="100" width="240" height="48" rx="6" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="592" y="121" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Col digits (0..4294967295)</text>
  <text x="592" y="139" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">up to 10B</text>

  <rect x="720" y="100" width="76" height="48" rx="6" fill="#1E2437" stroke="#B49CF5" stroke-width="1.2"/>
  <text x="758" y="121" text-anchor="middle" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">'H'</text>
  <text x="758" y="139" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">1B</text>

  <rect x="804" y="100" width="110" height="48" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="859" y="121" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Max</text>
  <text x="859" y="139" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">24 bytes</text>

  <!-- Panel 2: Three steps -->
  <rect x="28" y="188" width="904" height="234" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="212" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">2. Three steps inside the output buffer</text>

  <!-- Step 1: Reserve -->
  <text x="46" y="242" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Step 1: Reserve 24 bytes</text>
  <text x="270" y="242" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">ensure room for worst-case instruction before writing</text>
  <rect x="46" y="252" width="868" height="28" rx="5" fill="#0B0F19" stroke="#F2C47E" stroke-width="1.2" stroke-dasharray="5 3"/>
  <text x="480" y="270" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">24 reserved empty slots  [ 0 .. 23 ]</text>

  <!-- Step 2: Write -->
  <text x="46" y="304" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Step 2: Write ESC[10;6H</text>
  <text x="270" y="304" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">build_cup() writes directly at buf + len and returns 7</text>

  <rect x="46" y="314" width="54" height="36" rx="4" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="73" y="330" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">1B</text>
  <text x="73" y="344" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">ESC</text>

  <rect x="104" y="314" width="54" height="36" rx="4" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="131" y="330" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">5B</text>
  <text x="131" y="344" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">[</text>

  <rect x="162" y="314" width="54" height="36" rx="4" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="189" y="330" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">31</text>
  <text x="189" y="344" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">1</text>

  <rect x="220" y="314" width="54" height="36" rx="4" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="247" y="330" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">30</text>
  <text x="247" y="344" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">0</text>

  <rect x="278" y="314" width="54" height="36" rx="4" fill="#1E2437" stroke="#2A3150" stroke-width="1.2"/>
  <text x="305" y="330" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">3B</text>
  <text x="305" y="344" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">;</text>

  <rect x="336" y="314" width="54" height="36" rx="4" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="363" y="330" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">36</text>
  <text x="363" y="344" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">6</text>

  <rect x="394" y="314" width="54" height="36" rx="4" fill="#1E2437" stroke="#B49CF5" stroke-width="1.2"/>
  <text x="421" y="330" text-anchor="middle" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">48</text>
  <text x="421" y="344" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">H</text>

  <rect x="456" y="314" width="458" height="36" rx="4" fill="#0B0F19" stroke="#2A3150" stroke-width="1" stroke-dasharray="4 3"/>
  <text x="685" y="336" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">17 unused bytes remain available for the next command</text>

  <!-- Step 3: Commit -->
  <rect x="46" y="366" width="868" height="40" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.2"/>
  <text x="64" y="391" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Step 3: Commit 7 bytes</text>
  <text x="270" y="391" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">len += 7 advances write cursor to index 7, no temporary string copy needed</text>
</svg>
```

- [x] Step 2: Run `xmllint --noout public/images/notes/terminal/reserve-write-commit.svg && rsvg-convert public/images/notes/terminal/reserve-write-commit.svg -o /tmp/reserve-write-commit.png`
- [x] Step 3: Read `/tmp/reserve-write-commit.png` to confirm alignment and zero overlaps, adjust if needed, and re-run Step 2.
- [x] Step 4: Commit `public/images/notes/terminal/reserve-write-commit.svg`.

### Task 4: Create write_uint digit extraction and reversal SVG → verify: `xmllint --noout public/images/notes/terminal/write-uint-digit-extraction.svg` and `rsvg-convert public/images/notes/terminal/write-uint-digit-extraction.svg -o /tmp/write-uint-digit-extraction.png` exit 0 and `/tmp/write-uint-digit-extraction.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/write-uint-digit-extraction.svg`

- [x] Step 1: Write `public/images/notes/terminal/write-uint-digit-extraction.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="460" viewBox="0 0 960 460" role="img" aria-label="Extracting decimal digits from 120 using modulo 10 and divide 10, then reversing tmp ['0','2','1'] into destination buf ['1','2','0']">
  <defs>
    <marker id="arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8"/>
    </marker>
    <marker id="arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#8BD5A8"/>
    </marker>
    <marker id="arrow-yellow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#F2C47E"/>
    </marker>
  </defs>

  <rect x="1" y="1" width="958" height="458" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">write_uint(buf, 120): extract digits with % 10 and / 10, then reverse</text>

  <!-- Panel 1: Modulo & Division loop -->
  <rect x="28" y="60" width="904" height="196" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="84" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">1. Extract rightmost digit first (do-while loop produces digits in reverse)</text>

  <!-- Step 1 -->
  <rect x="46" y="102" width="200" height="136" rx="8" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="62" y="124" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Iteration 1</text>
  <text x="62" y="148" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">v = 120</text>
  <text x="62" y="172" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">120 % 10 = 0</text>
  <text x="62" y="192" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">tmp[0] = '0' (0x30)</text>
  <text x="62" y="218" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">120 / 10 = 12</text>

  <line x1="246" y1="170" x2="274" y2="170" stroke="#38BDF8" stroke-width="2" marker-end="url(#arrow-cyan)"/>

  <!-- Step 2 -->
  <rect x="280" y="102" width="200" height="136" rx="8" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="296" y="124" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Iteration 2</text>
  <text x="296" y="148" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">v = 12</text>
  <text x="296" y="172" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">12 % 10 = 2</text>
  <text x="296" y="192" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">tmp[1] = '2' (0x32)</text>
  <text x="296" y="218" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">12 / 10 = 1</text>

  <line x1="480" y1="170" x2="508" y2="170" stroke="#38BDF8" stroke-width="2" marker-end="url(#arrow-cyan)"/>

  <!-- Step 3 -->
  <rect x="514" y="102" width="200" height="136" rx="8" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="530" y="124" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Iteration 3</text>
  <text x="530" y="148" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">v = 1</text>
  <text x="530" y="172" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">1 % 10 = 1</text>
  <text x="530" y="192" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">tmp[2] = '1' (0x31)</text>
  <text x="530" y="218" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">1 / 10 = 0</text>

  <line x1="714" y1="170" x2="742" y2="170" stroke="#38BDF8" stroke-width="2" marker-end="url(#arrow-cyan)"/>

  <!-- Stop -->
  <rect x="748" y="102" width="166" height="136" rx="8" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.2"/>
  <text x="831" y="138" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">v == 0</text>
  <text x="831" y="164" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">Stop loop</text>
  <text x="831" y="194" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">n = 3 digits</text>
  <text x="831" y="216" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">tmp = "021"</text>

  <!-- Panel 2: Reverse copy into destination buffer -->
  <rect x="28" y="270" width="904" height="172" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="294" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">2. Reverse copy: buf[i] = tmp[n - i - 1]</text>

  <!-- tmp buffer -->
  <text x="46" y="324" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">tmp (reversed)</text>
  <rect x="190" y="304" width="92" height="36" rx="6" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="236" y="326" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">[0] '0'</text>
  <rect x="306" y="304" width="92" height="36" rx="6" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="352" y="326" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">[1] '2'</text>
  <rect x="422" y="304" width="92" height="36" rx="6" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="468" y="326" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">[2] '1'</text>

  <!-- Crossing reverse arrows -->
  <line x1="236" y1="340" x2="462" y2="386" stroke="#F2C47E" stroke-width="1.6" marker-end="url(#arrow-yellow)"/>
  <line x1="352" y1="340" x2="352" y2="386" stroke="#38BDF8" stroke-width="1.6" marker-end="url(#arrow-cyan)"/>
  <line x1="468" y1="340" x2="242" y2="386" stroke="#8BD5A8" stroke-width="1.6" marker-end="url(#arrow-green)"/>

  <!-- destination buf -->
  <text x="46" y="412" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">buf (output)</text>
  <rect x="190" y="390" width="92" height="38" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="236" y="407" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">[0] '1'</text>
  <text x="236" y="422" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">0x31</text>

  <rect x="306" y="390" width="92" height="38" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="352" y="407" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">[1] '2'</text>
  <text x="352" y="422" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">0x32</text>

  <rect x="422" y="390" width="92" height="38" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="468" y="407" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">[2] '0'</text>
  <text x="468" y="422" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">0x30</text>

  <!-- Right result summary card -->
  <rect x="556" y="308" width="358" height="116" rx="8" fill="#1E2437" stroke="#2A3150" stroke-width="1"/>
  <text x="574" y="334" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Returns 3 (exact byte count)</text>
  <text x="574" y="358" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Bytes written: 31 32 30</text>
  <text x="574" y="380" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">No '\0' null terminator appended</text>
  <text x="574" y="406" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">do-while ensures v = 0 still writes '0' (1 byte)</text>
</svg>
```

- [x] Step 2: Run `xmllint --noout public/images/notes/terminal/write-uint-digit-extraction.svg && rsvg-convert public/images/notes/terminal/write-uint-digit-extraction.svg -o /tmp/write-uint-digit-extraction.png`
- [x] Step 3: Read `/tmp/write-uint-digit-extraction.png` to confirm alignment and zero overlaps, adjust if needed, and re-run Step 2.
- [x] Step 4: Commit `public/images/notes/terminal/write-uint-digit-extraction.svg`.

### Task 5: Create CUP default parameter omission SVG → verify: `xmllint --noout public/images/notes/terminal/cup-default-omission.svg` and `rsvg-convert public/images/notes/terminal/cup-default-omission.svg -o /tmp/cup-default-omission.png` exit 0 and `/tmp/cup-default-omission.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/cup-default-omission.svg`

- [x] Step 1: Write `public/images/notes/terminal/cup-default-omission.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="460" viewBox="0 0 960 460" role="img" aria-label="Comparing full versus shortened CUP escape sequences across all four default parameter cases, reducing 26 bytes to 20 bytes">
  <defs>
    <marker id="arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#8BD5A8"/>
    </marker>
    <marker id="arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#8C93BA"/>
    </marker>
  </defs>

  <rect x="1" y="1" width="958" height="458" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">optimizing cup: omitting default row=1 and col=1 parameters (red = removed)</text>

  <!-- Column headers -->
  <text x="46" y="72" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Case (0-based -> terminal)</text>
  <text x="278" y="72" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Full cup() bytes</text>
  <text x="546" y="72" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Short cup_short()</text>
  <text x="774" y="72" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Saved</text>

  <!-- Case 1: (0, 0) -> Row 1, Col 1 -->
  <rect x="28" y="84" width="904" height="66" rx="8" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="110" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">1. Both default</text>
  <text x="46" y="132" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">(0, 0) -> Row 1, Col 1</text>

  <rect x="278" y="96" width="212" height="42" rx="6" fill="#1E2437" stroke="#2A3150" stroke-width="1"/>
  <text x="294" y="122" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">ESC [ <tspan fill="#F27A9B" font-weight="700">1 ; 1</tspan> H</text>
  <text x="444" y="122" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">6B</text>

  <line x1="496" y1="117" x2="536" y2="117" stroke="#8BD5A8" stroke-width="2" marker-end="url(#arrow-green)"/>

  <rect x="546" y="96" width="204" height="42" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="562" y="122" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">ESC [ H</text>
  <text x="708" y="122" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">3B</text>

  <text x="774" y="113" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">-3 bytes</text>
  <text x="774" y="133" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">50.0% shorter</text>

  <!-- Case 2: (0, 9) -> Row 10, Col 1 -->
  <rect x="28" y="160" width="904" height="66" rx="8" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="186" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">2. Column default</text>
  <text x="46" y="208" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">(0, 9) -> Row 10, Col 1</text>

  <rect x="278" y="172" width="212" height="42" rx="6" fill="#1E2437" stroke="#2A3150" stroke-width="1"/>
  <text x="294" y="198" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">ESC [ 1 0 <tspan fill="#F27A9B" font-weight="700">; 1</tspan> H</text>
  <text x="444" y="198" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">7B</text>

  <line x1="496" y1="193" x2="536" y2="193" stroke="#8BD5A8" stroke-width="2" marker-end="url(#arrow-green)"/>

  <rect x="546" y="172" width="204" height="42" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="562" y="198" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">ESC [ 1 0 H</text>
  <text x="708" y="198" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">5B</text>

  <text x="774" y="189" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">-2 bytes</text>
  <text x="774" y="209" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">28.6% shorter</text>

  <!-- Case 3: (5, 0) -> Row 1, Col 6 -->
  <rect x="28" y="236" width="904" height="66" rx="8" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="262" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">3. Row default</text>
  <text x="46" y="284" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">(5, 0) -> Row 1, Col 6</text>

  <rect x="278" y="248" width="212" height="42" rx="6" fill="#1E2437" stroke="#2A3150" stroke-width="1"/>
  <text x="294" y="274" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">ESC [ <tspan fill="#F27A9B" font-weight="700">1</tspan> <tspan fill="#38BDF8">;</tspan> 6 H</text>
  <text x="444" y="274" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">6B</text>

  <line x1="496" y1="269" x2="536" y2="269" stroke="#8BD5A8" stroke-width="2" marker-end="url(#arrow-green)"/>

  <rect x="546" y="248" width="204" height="42" rx="6" fill="#1E2437" stroke="#38BDF8" stroke-width="1.5"/>
  <text x="562" y="274" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">ESC [ ; 6 H</text>
  <text x="708" y="274" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">5B</text>

  <text x="774" y="265" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">-1 byte</text>
  <text x="774" y="285" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">keep ';' for col 6</text>

  <!-- Case 4: (5, 9) -> Row 10, Col 6 -->
  <rect x="28" y="312" width="904" height="66" rx="8" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="338" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">4. Neither default</text>
  <text x="46" y="360" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">(5, 9) -> Row 10, Col 6</text>

  <rect x="278" y="324" width="212" height="42" rx="6" fill="#1E2437" stroke="#2A3150" stroke-width="1"/>
  <text x="294" y="350" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">ESC [ 1 0 ; 6 H</text>
  <text x="444" y="350" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">7B</text>

  <line x1="496" y1="345" x2="536" y2="345" stroke="#8C93BA" stroke-width="2" marker-end="url(#arrow-muted)"/>

  <rect x="546" y="324" width="204" height="42" rx="6" fill="#1E2437" stroke="#2A3150" stroke-width="1.2"/>
  <text x="562" y="350" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">ESC [ 1 0 ; 6 H</text>
  <text x="708" y="350" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">7B</text>

  <text x="774" y="341" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">0 bytes</text>
  <text x="774" y="361" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">already minimal</text>

  <!-- Summary footer -->
  <rect x="28" y="394" width="904" height="48" rx="8" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.2"/>
  <text x="48" y="423" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Total across all 4 cases:</text>
  <text x="278" y="423" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">26 bytes (full)</text>
  <text x="434" y="423" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">-&gt;</text>
  <text x="468" y="423" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">20 bytes (short)</text>
  <text x="646" y="423" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">6 bytes saved (23.1%)</text>
</svg>
```

- [x] Step 2: Run `xmllint --noout public/images/notes/terminal/cup-default-omission.svg && rsvg-convert public/images/notes/terminal/cup-default-omission.svg -o /tmp/cup-default-omission.png`
- [x] Step 3: Read `/tmp/cup-default-omission.png` to confirm alignment and zero overlaps, adjust if needed, and re-run Step 2.
- [x] Step 4: Commit `public/images/notes/terminal/cup-default-omission.svg`.

### Task 6: Create frame direct buffer write SVG → verify: `xmllint --noout public/images/notes/terminal/frame-direct-buffer-write.svg` and `rsvg-convert public/images/notes/terminal/frame-direct-buffer-write.svg -o /tmp/frame-direct-buffer-write.png` exit 0 and `/tmp/frame-direct-buffer-write.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/frame-direct-buffer-write.svg`

- [x] Step 1: Write `public/images/notes/terminal/frame-direct-buffer-write.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="480" viewBox="0 0 960 480" role="img" aria-label="10 by 5 terminal frame with five X marks comparing 47-byte full builder against 39-byte short builder, and put_move writing ESC[H directly into o->buf at offset 4">
  <defs>
    <marker id="arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#8BD5A8"/>
    </marker>
    <marker id="arrow-yellow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#F2C47E"/>
    </marker>
  </defs>

  <rect x="1" y="1" width="958" height="478" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">frame.c: 10x5 picture, direct buffer writes via put_move(), and 47b vs 39b</text>

  <!-- Panel 1: 10x5 Frame & Byte comparison -->
  <rect x="28" y="60" width="904" height="176" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="84" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">1. Same 10x5 frame drawn by cup() vs cup_short()</text>

  <!-- 10x5 screen preview -->
  <rect x="46" y="98" width="380" height="122" rx="8" fill="#0B0F19" stroke="#2A3150" stroke-width="1.2"/>
  <text x="64" y="118" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">Row 1</text>
  <text x="64" y="138" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">Row 2</text>
  <text x="64" y="158" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">Row 3</text>
  <text x="64" y="178" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">Row 4</text>
  <text x="64" y="198" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">Row 5</text>

  <g font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" text-anchor="middle">
    <!-- Row 1 -->
    <text x="122" y="118" fill="#8BD5A8" font-weight="700">X</text>
    <text x="152" y="118" fill="#2A3150">.</text><text x="182" y="118" fill="#2A3150">.</text><text x="212" y="118" fill="#2A3150">.</text><text x="242" y="118" fill="#2A3150">.</text><text x="272" y="118" fill="#2A3150">.</text><text x="302" y="118" fill="#2A3150">.</text><text x="332" y="118" fill="#2A3150">.</text><text x="362" y="118" fill="#2A3150">.</text>
    <text x="392" y="118" fill="#8BD5A8" font-weight="700">X</text>
    <!-- Row 2 -->
    <text x="122" y="138" fill="#2A3150">.</text><text x="152" y="138" fill="#2A3150">.</text><text x="182" y="138" fill="#2A3150">.</text><text x="212" y="138" fill="#2A3150">.</text><text x="242" y="138" fill="#2A3150">.</text><text x="272" y="138" fill="#2A3150">.</text><text x="302" y="138" fill="#2A3150">.</text><text x="332" y="138" fill="#2A3150">.</text><text x="362" y="138" fill="#2A3150">.</text><text x="392" y="138" fill="#2A3150">.</text>
    <!-- Row 3 -->
    <text x="122" y="158" fill="#2A3150">.</text><text x="152" y="158" fill="#2A3150">.</text><text x="182" y="158" fill="#2A3150">.</text><text x="212" y="158" fill="#2A3150">.</text>
    <text x="242" y="158" fill="#38BDF8" font-weight="700">X</text>
    <text x="272" y="158" fill="#2A3150">.</text><text x="302" y="158" fill="#2A3150">.</text><text x="332" y="158" fill="#2A3150">.</text><text x="362" y="158" fill="#2A3150">.</text><text x="392" y="158" fill="#2A3150">.</text>
    <!-- Row 4 -->
    <text x="122" y="178" fill="#2A3150">.</text><text x="152" y="178" fill="#2A3150">.</text><text x="182" y="178" fill="#2A3150">.</text><text x="212" y="178" fill="#2A3150">.</text><text x="242" y="178" fill="#2A3150">.</text><text x="272" y="178" fill="#2A3150">.</text><text x="302" y="178" fill="#2A3150">.</text><text x="332" y="178" fill="#2A3150">.</text><text x="362" y="178" fill="#2A3150">.</text><text x="392" y="178" fill="#2A3150">.</text>
    <!-- Row 5 -->
    <text x="122" y="198" fill="#8BD5A8" font-weight="700">X</text>
    <text x="152" y="198" fill="#2A3150">.</text><text x="182" y="198" fill="#2A3150">.</text><text x="212" y="198" fill="#2A3150">.</text><text x="242" y="198" fill="#2A3150">.</text><text x="272" y="198" fill="#2A3150">.</text><text x="302" y="198" fill="#2A3150">.</text><text x="332" y="198" fill="#2A3150">.</text><text x="362" y="198" fill="#2A3150">.</text>
    <text x="392" y="198" fill="#8BD5A8" font-weight="700">X</text>
  </g>
  <text x="64" y="213" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">5 points: (0,0), (9,0), (0,4), (9,4), (4,2)</text>

  <!-- Right comparison bars -->
  <rect x="446" y="98" width="468" height="122" rx="8" fill="#1E2437" stroke="#2A3150" stroke-width="1"/>
  <text x="464" y="122" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">full (cup)</text>
  <rect x="596" y="108" width="246" height="22" rx="4" fill="#F2C47E" fill-opacity="0.22" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="854" y="123" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">47 B</text>

  <text x="464" y="158" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">shrt (cup_short)</text>
  <rect x="596" y="144" width="204" height="22" rx="4" fill="#8BD5A8" fill-opacity="0.25" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="854" y="159" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">39 B</text>

  <text x="464" y="190" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Both: 4B clear + 5B 'X' + 1 write() syscall</text>
  <text x="464" y="209" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Cursor moves: 38B -&gt; 30B (8 bytes saved, 17.02%)</text>

  <!-- Panel 2: Direct write into struct out -->
  <rect x="28" y="250" width="904" height="212" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="274" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">2. put_move(&amp;shrt, cup_short, 0, 0) writes directly at o-&gt;buf + o-&gt;len</text>

  <!-- Before row -->
  <text x="46" y="316" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Before</text>
  <text x="46" y="334" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">len = 4</text>

  <rect x="136" y="294" width="66" height="44" rx="5" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="169" y="314" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">ESC</text>
  <text x="169" y="330" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">[0]</text>

  <rect x="208" y="294" width="66" height="44" rx="5" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="241" y="314" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">[</text>
  <text x="241" y="330" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">[1]</text>

  <rect x="280" y="294" width="66" height="44" rx="5" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="313" y="314" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">2</text>
  <text x="313" y="330" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">[2]</text>

  <rect x="352" y="294" width="66" height="44" rx="5" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="385" y="314" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">J</text>
  <text x="385" y="330" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">[3]</text>

  <rect x="424" y="294" width="66" height="44" rx="5" fill="#0B0F19" stroke="#38BDF8" stroke-width="1.2" stroke-dasharray="4 3"/>
  <text x="457" y="320" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">[4] next</text>

  <rect x="496" y="294" width="66" height="44" rx="5" fill="#0B0F19" stroke="#2A3150" stroke-width="1" stroke-dasharray="4 3"/>
  <text x="529" y="320" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">[5]</text>

  <rect x="568" y="294" width="66" height="44" rx="5" fill="#0B0F19" stroke="#2A3150" stroke-width="1" stroke-dasharray="4 3"/>
  <text x="601" y="320" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">[6]</text>

  <text x="654" y="313" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">o-&gt;buf + 4 passed to mv()</text>
  <text x="654" y="331" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">writes 3 bytes in place</text>

  <!-- Down arrow -->
  <line x1="457" y1="342" x2="457" y2="372" stroke="#8BD5A8" stroke-width="2" marker-end="url(#arrow-green)"/>
  <text x="472" y="362" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">o-&gt;len += cup_short(o-&gt;buf + 4, 0, 0)  // returns 3</text>

  <!-- After row -->
  <text x="46" y="400" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">After</text>
  <text x="46" y="418" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">len = 7</text>

  <rect x="136" y="378" width="66" height="44" rx="5" fill="#1E2437" stroke="#2A3150" stroke-width="1"/>
  <text x="169" y="398" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">ESC</text>
  <text x="169" y="414" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">[0]</text>

  <rect x="208" y="378" width="66" height="44" rx="5" fill="#1E2437" stroke="#2A3150" stroke-width="1"/>
  <text x="241" y="398" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">[</text>
  <text x="241" y="414" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">[1]</text>

  <rect x="280" y="378" width="66" height="44" rx="5" fill="#1E2437" stroke="#2A3150" stroke-width="1"/>
  <text x="313" y="398" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">2</text>
  <text x="313" y="414" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">[2]</text>

  <rect x="352" y="378" width="66" height="44" rx="5" fill="#1E2437" stroke="#2A3150" stroke-width="1"/>
  <text x="385" y="398" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">J</text>
  <text x="385" y="414" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">[3]</text>

  <rect x="424" y="378" width="66" height="44" rx="5" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="457" y="398" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">ESC</text>
  <text x="457" y="414" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">[4]</text>

  <rect x="496" y="378" width="66" height="44" rx="5" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="529" y="398" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">[</text>
  <text x="529" y="414" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">[5]</text>

  <rect x="568" y="378" width="66" height="44" rx="5" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="601" y="398" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">H</text>
  <text x="601" y="414" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">[6]</text>

  <text x="654" y="398" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Committed in place (zero copy)</text>
  <text x="654" y="416" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Next write starts at index 7</text>

  <text x="46" y="448" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">draw() only builds bytes in memory. main() sends shrt.buf in a single write() call.</text>
</svg>
```

- [x] Step 2: Run `xmllint --noout public/images/notes/terminal/frame-direct-buffer-write.svg && rsvg-convert public/images/notes/terminal/frame-direct-buffer-write.svg -o /tmp/frame-direct-buffer-write.png`
- [x] Step 3: Read `/tmp/frame-direct-buffer-write.png` to confirm alignment and zero overlaps, adjust if needed, and re-run Step 2.
- [x] Step 4: Commit `public/images/notes/terminal/frame-direct-buffer-write.svg`.

### Task 7: Create absolute vs relative cursor movement SVG → verify: `xmllint --noout public/images/notes/terminal/absolute-vs-relative-cursor.svg` and `rsvg-convert public/images/notes/terminal/absolute-vs-relative-cursor.svg -o /tmp/absolute-vs-relative-cursor.png` exit 0 and `/tmp/absolute-vs-relative-cursor.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/absolute-vs-relative-cursor.svg`

- [ ] Step 1: Write `public/images/notes/terminal/absolute-vs-relative-cursor.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="340" viewBox="0 0 960 340" role="img" aria-label="Row 5 cursor at column 2 after printing X moving 8 columns right to column 10, comparing 7-byte absolute ESC[5;10H with 4-byte relative ESC[8C">
  <defs>
    <marker id="arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8"/>
    </marker>
  </defs>

  <rect x="1" y="1" width="958" height="338" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">beyond default omission: absolute cup (7 bytes) vs relative move (4 bytes)</text>

  <!-- Panel 1: Row 5 cell strip -->
  <rect x="28" y="60" width="904" height="136" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="84" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">Row 5: after drawing 'X' at col 1, cursor sits at col 2 and needs col 10</text>

  <!-- 10 cells (x=114..894, step 78) -->
  <text x="46" y="132" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Row 5</text>

  <g font-family="JetBrains Mono, ui-monospace, monospace" font-size="10" fill="#8C93BA" text-anchor="middle">
    <text x="148" y="106">1</text><text x="226" y="106">2</text><text x="304" y="106">3</text><text x="382" y="106">4</text><text x="460" y="106">5</text>
    <text x="538" y="106">6</text><text x="616" y="106">7</text><text x="694" y="106">8</text><text x="772" y="106">9</text><text x="850" y="106" fill="#38BDF8" font-weight="700">10</text>
  </g>

  <rect x="116" y="112" width="64" height="32" rx="5" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="148" y="133" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">X</text>

  <rect x="194" y="112" width="64" height="32" rx="5" fill="#1E2437" stroke="#F2C47E" stroke-width="1.8"/>
  <rect x="220" y="121" width="12" height="14" rx="1" fill="#F2C47E"/>

  <rect x="272" y="112" width="64" height="32" rx="5" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="304" y="132" text-anchor="middle" fill="#2A3150" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">.</text>

  <rect x="350" y="112" width="64" height="32" rx="5" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="382" y="132" text-anchor="middle" fill="#2A3150" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">.</text>

  <rect x="428" y="112" width="64" height="32" rx="5" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="460" y="132" text-anchor="middle" fill="#2A3150" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">.</text>

  <rect x="506" y="112" width="64" height="32" rx="5" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="538" y="132" text-anchor="middle" fill="#2A3150" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">.</text>

  <rect x="584" y="112" width="64" height="32" rx="5" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="616" y="132" text-anchor="middle" fill="#2A3150" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">.</text>

  <rect x="662" y="112" width="64" height="32" rx="5" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="694" y="132" text-anchor="middle" fill="#2A3150" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">.</text>

  <rect x="740" y="112" width="64" height="32" rx="5" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="772" y="132" text-anchor="middle" fill="#2A3150" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">.</text>

  <rect x="818" y="112" width="64" height="32" rx="5" fill="#1E2437" stroke="#38BDF8" stroke-width="1.5" stroke-dasharray="4 3"/>
  <text x="850" y="132" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">target</text>

  <!-- Jump bracket from col 2 to col 10 -->
  <path d="M 226 148 L 226 172 L 850 172 L 850 150" fill="none" stroke="#38BDF8" stroke-width="2" marker-end="url(#arrow-cyan)"/>
  <rect x="466" y="160" width="144" height="22" rx="4" fill="#0F1422"/>
  <text x="538" y="175" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">move right 8 cols</text>

  <!-- Panel 2: Two side-by-side cards -->
  <rect x="28" y="210" width="442" height="112" rx="10" fill="#0F1422" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="46" y="236" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">Absolute positioning: ESC[5;10H</text>
  <text x="380" y="236" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">7 bytes</text>
  <text x="46" y="262" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">1B 5B 35 3B 31 30 48</text>
  <text x="46" y="286" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Stateless: works from any starting cell</text>
  <text x="46" y="305" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Neither row 5 nor col 10 can be omitted</text>

  <rect x="490" y="210" width="442" height="112" rx="10" fill="#0F1422" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="508" y="236" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">Relative move (CUF): ESC[8C</text>
  <text x="842" y="236" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">4 bytes</text>
  <text x="508" y="262" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">1B 5B 38 43</text>
  <text x="646" y="262" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">saves 3 bytes (42.9%)</text>
  <text x="508" y="286" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Requires tracking current cursor state (5, 2)</text>
  <text x="508" y="305" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Sets up the next part of the series</text>
</svg>
```

- [ ] Step 2: Run `xmllint --noout public/images/notes/terminal/absolute-vs-relative-cursor.svg && rsvg-convert public/images/notes/terminal/absolute-vs-relative-cursor.svg -o /tmp/absolute-vs-relative-cursor.png`
- [ ] Step 3: Read `/tmp/absolute-vs-relative-cursor.png` to confirm alignment and zero overlaps, adjust if needed, and re-run Step 2.
- [ ] Step 4: Commit `public/images/notes/terminal/absolute-vs-relative-cursor.svg`.

### Task 8: Add intro paragraph, fix cover image src, replace ASCII diagrams with the 7 SVGs in 03-escape-sequence-part-2.md, and verify build, tests, and size budget → verify: `ASTRO_TELEMETRY_DISABLED=1 npm run build && npm test && npm run size` exits 0 and `node` check confirms all 8 referenced images exist under `public/` with matching SVG dimensions

**Blocked by:** Task 1, Task 2, Task 3, Task 4, Task 5, Task 6, Task 7

**Files:**
- Modify: `src/content/notes/terminal/03-escape-sequence-part-2.md:10-14`
- Modify: `src/content/notes/terminal/03-escape-sequence-part-2.md:50-60`
- Modify: `src/content/notes/terminal/03-escape-sequence-part-2.md:158-175`
- Modify: `src/content/notes/terminal/03-escape-sequence-part-2.md:525-539`
- Modify: `src/content/notes/terminal/03-escape-sequence-part-2.md:678-694`
- Modify: `src/content/notes/terminal/03-escape-sequence-part-2.md:748-771`
- Modify: `src/content/notes/terminal/03-escape-sequence-part-2.md:1095-1127`
- Modify: `src/content/notes/terminal/03-escape-sequence-part-2.md:1749-1775`
- Modify: `src/content/notes/terminal/03-escape-sequence-part-2.md:2077-2086`

- [ ] Step 1: Update `src/content/notes/terminal/03-escape-sequence-part-2.md`:
  1. Replace `Intro paragraph.` on line 10 with:
     `In the [previous part](/blog/terminal/02-escape-sequences/), we saw how a terminal reads text and escape sequences from one byte stream, how single control bytes move the cursor, and how output buffering cuts down system calls. In this part, we open up CSI sequences and build them ourselves in C. We will break down the introducer, parameter bytes, and final byte, write an integer-to-ASCII encoder and cursor-position builder directly into a memory buffer without printf, optimize sequences by omitting default parameters, and draw a buffered frame to measure exact byte savings before seeing where relative cursor movement takes over.`
  2. Fix line 13 cover image `src` from `/images/notes/terminal/cozy-escape-sequence-night-study-02.png` to `/images/notes/terminal/cozy-terminal-night-study-02.png`.
  3. Replace the ASCII diagram at lines 51-59 (`ESC [ 1 0 ; 6 H` three-part breakdown) with:
     `<img width="960" height="420" alt="Three-part breakdown of CSI sequence ESC[10;6H into 2-byte introducer, 4-byte ASCII parameters, and 1-byte final byte alongside CSI parameter, intermediate, and final byte ranges." src="/images/notes/terminal/csi-three-part-structure.svg" loading="lazy" decoding="async" />`
  4. Replace the ASCII 10x6 grid at lines 159-174 with:
     `<img width="960" height="450" alt="A 10-row by 6-column 1-based terminal coordinate grid with the cursor at row 10 column 6, mapped from zero-based C coordinates x=5 y=9 into ESC[10;6H." src="/images/notes/terminal/cup-coordinate-grid.svg" loading="lazy" decoding="async" />`
  5. Replace the ASCII reserve/write/commit diagram at lines 526-538 with:
     `<img width="960" height="440" alt="Worst-case 24-byte CUP capacity breakdown and the three-step reserve 24 bytes, write 7 bytes of ESC[10;6H, and commit 7 bytes buffer pattern." src="/images/notes/terminal/reserve-write-commit.svg" loading="lazy" decoding="async" />`
  6. Replace the ASCII modulo/divide flowchart at lines 679-693 with:
     `<img width="960" height="460" alt="Tracing write_uint(buf, 120) through modulo 10 and integer division by 10 to produce tmp ['0','2','1'] and reversing it into destination buf ['1','2','0'] (0x31 0x32 0x30)." src="/images/notes/terminal/write-uint-digit-extraction.svg" loading="lazy" decoding="async" />`
     And simplify the redundant ASCII boxes at lines 748-753 (`Index: 0 1 2`) and 765-770 (`Temporary buffer ... Destination ...`) into compact one-line code snippets (`tmp: ['0', '2', '1']` and `buf: ['1', '2', '0']`) so no box-drawing ASCII art duplicates the SVG right above.
  7. Replace the ASCII full-vs-short comparison blocks at lines 1096-1126 with:
     `<img width="960" height="460" alt="Byte-by-byte comparison of full cup() versus shortened cup_short() across all four default parameter cases, reducing 26 bytes to 20 bytes (23.1% saved)." src="/images/notes/terminal/cup-default-omission.svg" loading="lazy" decoding="async" />`
  8. Replace the two ASCII buffer diagrams at lines 1750-1774 (and the brief call between them) cleanly while preserving the prose (`Now we call put_move(&shrt, cup_short, 0, 0); ...`) by placing right after line 1765:
     `<img width="960" height="480" alt="The 10 by 5 five-X terminal frame comparing 47-byte full output against 39-byte short output, and put_move() writing ESC[H directly at o->buf + 4 to advance len from 4 to 7." src="/images/notes/terminal/frame-direct-buffer-write.svg" loading="lazy" decoding="async" />`
  9. Replace the ASCII row-5 cursor jump diagram at lines 2078-2085 with:
     `<img width="960" height="340" alt="Row 5 with X at column 1 and cursor at column 2 moving 8 columns right to column 10, comparing 7-byte absolute ESC[5;10H against 4-byte relative ESC[8C." src="/images/notes/terminal/absolute-vs-relative-cursor.svg" loading="lazy" decoding="async" />`

- [ ] Step 2: Run `node -e 'import("node:fs").then(fs => { const md = fs.readFileSync("src/content/notes/terminal/03-escape-sequence-part-2.md", "utf8"); const imgs = [...md.matchAll(/<img width="(\d+)" height="(\d+)"[^>]+src="(\/images\/notes\/terminal\/[^"]+)"/g)]; if (imgs.length < 8) process.exit(1); for (const [, w, h, src] of imgs) { if (!fs.existsSync("public" + src)) process.exit(1); if (src.endsWith(".svg")) { const svg = fs.readFileSync("public" + src, "utf8"); if (!svg.includes(`width="${w}"`) || !svg.includes(`height="${h}"`)) process.exit(1); } } })'`
- [ ] Step 3: Run `ASTRO_TELEMETRY_DISABLED=1 npm run build && npm test && npm run size`
- [ ] Step 4: Commit `src/content/notes/terminal/03-escape-sequence-part-2.md`.
