# terminal-part-2-diagrams: Implementation Plan

**Spec:** docs/specs/2026-11-27-terminal-part-2-diagrams-design.md
**Goal:** Add four standalone dark-theme SVG diagrams illustrating every major section of `src/content/notes/terminal/02-escape-sequences.md` in the visual style of Part 1.
**Architecture:** Four independent 960px-wide SVG assets live under `public/images/notes/terminal/` using the terminal window frame, `JetBrains Mono` typography, and palette from `src/styles/tokens.css`. `src/content/notes/terminal/02-escape-sequences.md` references them via lazy `<img>` tags without altering existing prose or Astro layouts.

## Global constraints

- Zero new runtime or dev dependencies.
- Reuse the exact visual language of Part 1 SVGs (`public/images/notes/terminal/*.svg`) and `src/styles/tokens.css` (`#0B0F19`, `#0F1422`, `#1E2437`, `#2A3150`, `#F1F5FF`, `#D8D9F7`, `#8C93BA`, `#38BDF8`, `#8BD5A8`, `#B49CF5`, `#F2C47E`, `#F27A9B`, `#7AA2F7`).
- Embed SVGs with `<img>` tags rather than inline `<svg>` so HTML size stays well inside the 30KB gzipped budget enforced by `scripts/size.mjs`.
- Run limits: at most 3 verify rounds, at most $0 on paid runs.

### Task 1: Create CSI parser and cursor SVG → verify: `xmllint --noout public/images/notes/terminal/csi-parser-and-cursor.svg` and `rsvg-convert public/images/notes/terminal/csi-parser-and-cursor.svg -o /tmp/csi-parser-and-cursor.png` exit 0 and `/tmp/csi-parser-and-cursor.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/csi-parser-and-cursor.svg`

- [x] Step 1: Write `public/images/notes/terminal/csi-parser-and-cursor.svg` with the following SVG markup:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="480" viewBox="0 0 960 480" role="img" aria-label="Anatomy of CSI escape sequence ESC[3;4H and stream trace of H i ESC[1;1H ! showing parser state, cursor coordinates, and cell overwrite">
  <rect x="1" y="1" width="958" height="478" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">how a terminal reads bytes: csi anatomy, parser state, and cursor overwrite</text>

  <!-- Panel 1: CSI Anatomy -->
  <rect x="28" y="60" width="904" height="166" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="84" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">1. CSI anatomy:  ESC [ 3 ; 4 H   (move cursor to row 3, col 4)</text>

  <!-- Byte cards -->
  <rect x="46" y="102" width="88" height="54" rx="6" fill="#1E2437" stroke="#F2C47E" stroke-width="1.5"/>
  <text x="90" y="124" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">1B</text>
  <text x="90" y="144" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">ESC</text>

  <rect x="142" y="102" width="88" height="54" rx="6" fill="#1E2437" stroke="#F2C47E" stroke-width="1.5"/>
  <text x="186" y="124" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">5B</text>
  <text x="186" y="144" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">[</text>
  <text x="138" y="176" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">CSI introducer</text>
  <text x="138" y="192" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">enters CSI state</text>

  <rect x="250" y="102" width="88" height="54" rx="6" fill="#1E2437" stroke="#38BDF8" stroke-width="1.5"/>
  <text x="294" y="124" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">33</text>
  <text x="294" y="144" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">'3'</text>
  <text x="294" y="176" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">ASCII digit</text>
  <text x="294" y="192" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">row = 3</text>

  <rect x="346" y="102" width="88" height="54" rx="6" fill="#1E2437" stroke="#2A3150" stroke-width="1.5"/>
  <text x="390" y="124" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">3B</text>
  <text x="390" y="144" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">';'</text>
  <text x="390" y="176" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">separator</text>
  <text x="390" y="192" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">between params</text>

  <rect x="442" y="102" width="88" height="54" rx="6" fill="#1E2437" stroke="#38BDF8" stroke-width="1.5"/>
  <text x="486" y="124" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">34</text>
  <text x="486" y="144" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">'4'</text>
  <text x="486" y="176" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">ASCII digit</text>
  <text x="486" y="192" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">col = 4</text>

  <rect x="550" y="102" width="104" height="54" rx="6" fill="#1E2437" stroke="#B49CF5" stroke-width="1.5"/>
  <text x="602" y="124" text-anchor="middle" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">48</text>
  <text x="602" y="144" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">'H'</text>
  <text x="602" y="176" text-anchor="middle" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">final byte</text>
  <text x="602" y="192" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">runs cursor move</text>

  <!-- Dual-role callout -->
  <rect x="674" y="98" width="240" height="108" rx="8" fill="#1E2437" stroke="#B49CF5" stroke-width="1.2"/>
  <text x="690" y="122" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Same byte 0x48, two roles</text>
  <text x="690" y="146" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">TEXT state -&gt; draw 'H'</text>
  <text x="690" y="166" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">CSI state  -&gt; move cursor</text>
  <text x="690" y="192" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">Parser state decides the role</text>

  <!-- Panel 2: Stream trace -->
  <rect x="28" y="240" width="904" height="222" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="264" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">2. Stream trace:  H i ESC[1;1H !   (cursor jump never erases, next byte overwrites)</text>

  <!-- Table column headers -->
  <text x="46" y="286" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Bytes read</text>
  <text x="276" y="286" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Parser state</text>
  <text x="444" y="286" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Cursor</text>
  <text x="614" y="286" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Screen row 1 (col 1..4)</text>

  <!-- Row 1: H -->
  <rect x="46" y="294" width="868" height="30" rx="5" fill="#1E2437"/>
  <text x="58" y="313" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">48  (H)</text>
  <text x="276" y="313" fill="#7AA2F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">TEXT</text>
  <text x="444" y="313" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">row 1, col 2</text>
  <rect x="614" y="298" width="32" height="22" rx="3" fill="#0B0F19" stroke="#7AA2F7" stroke-width="1"/>
  <text x="630" y="313" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">H</text>
  <rect x="652" y="298" width="32" height="22" rx="3" fill="#0B0F19" stroke="#F2C47E" stroke-width="1.5"/>
  <text x="668" y="313" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">_</text>
  <rect x="690" y="298" width="32" height="22" rx="3" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="706" y="313" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">.</text>
  <rect x="728" y="298" width="32" height="22" rx="3" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="744" y="313" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">.</text>
  <text x="776" y="313" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">draw H, advance</text>

  <!-- Row 2: i -->
  <rect x="46" y="330" width="868" height="30" rx="5" fill="#1E2437"/>
  <text x="58" y="349" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">69  (i)</text>
  <text x="276" y="349" fill="#7AA2F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">TEXT</text>
  <text x="444" y="349" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">row 1, col 3</text>
  <rect x="614" y="334" width="32" height="22" rx="3" fill="#0B0F19" stroke="#7AA2F7" stroke-width="1"/>
  <text x="630" y="349" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">H</text>
  <rect x="652" y="334" width="32" height="22" rx="3" fill="#0B0F19" stroke="#7AA2F7" stroke-width="1"/>
  <text x="668" y="349" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">i</text>
  <rect x="690" y="334" width="32" height="22" rx="3" fill="#0B0F19" stroke="#F2C47E" stroke-width="1.5"/>
  <text x="706" y="349" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">_</text>
  <rect x="728" y="334" width="32" height="22" rx="3" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="744" y="349" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">.</text>
  <text x="776" y="349" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">draw i, advance</text>

  <!-- Row 3: ESC[1;1H -->
  <rect x="46" y="366" width="868" height="30" rx="5" fill="#1E2437"/>
  <text x="58" y="385" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">1B 5B 31 3B 31 48</text>
  <text x="276" y="385" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">ESC -&gt; CSI</text>
  <text x="444" y="385" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">row 1, col 1</text>
  <rect x="614" y="370" width="32" height="22" rx="3" fill="#0B0F19" stroke="#F2C47E" stroke-width="1.5"/>
  <text x="630" y="385" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">H</text>
  <rect x="652" y="370" width="32" height="22" rx="3" fill="#0B0F19" stroke="#7AA2F7" stroke-width="1"/>
  <text x="668" y="385" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">i</text>
  <rect x="690" y="370" width="32" height="22" rx="3" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="706" y="385" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">.</text>
  <rect x="728" y="370" width="32" height="22" rx="3" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="744" y="385" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">.</text>
  <text x="776" y="385" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">move only, keep H</text>

  <!-- Row 4: ! -->
  <rect x="46" y="402" width="868" height="30" rx="5" fill="#1E2437"/>
  <text x="58" y="421" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">21  (!)</text>
  <text x="276" y="421" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">TEXT</text>
  <text x="444" y="421" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">row 1, col 2</text>
  <rect x="614" y="406" width="32" height="22" rx="3" fill="#0B0F19" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="630" y="421" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">!</text>
  <rect x="652" y="406" width="32" height="22" rx="3" fill="#0B0F19" stroke="#F2C47E" stroke-width="1.5"/>
  <text x="668" y="421" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">i</text>
  <rect x="690" y="406" width="32" height="22" rx="3" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="706" y="421" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">.</text>
  <rect x="728" y="406" width="32" height="22" rx="3" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="744" y="421" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">.</text>
  <text x="776" y="421" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">overwrites H -&gt; !i</text>

  <text x="46" y="451" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Yellow cell border marks cursor position. Splitting ESC and [1;1H across two writes gives the same result.</text>
</svg>
```

- [x] Step 2: Run `xmllint --noout public/images/notes/terminal/csi-parser-and-cursor.svg && rsvg-convert public/images/notes/terminal/csi-parser-and-cursor.svg -o /tmp/csi-parser-and-cursor.png`
- [x] Step 3: Read `/tmp/csi-parser-and-cursor.png` to verify zero overlapping or clipped text, adjust coordinates if needed, and re-run Step 2.
- [x] Step 4: Commit `public/images/notes/terminal/csi-parser-and-cursor.svg`.

### Task 2: Create ex1 stream and xxd SVG → verify: `xmllint --noout public/images/notes/terminal/ex1-stream-and-xxd.svg` and `rsvg-convert public/images/notes/terminal/ex1-stream-and-xxd.svg -o /tmp/ex1-stream-and-xxd.png` exit 0 and `/tmp/ex1-stream-and-xxd.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/ex1-stream-and-xxd.svg`

- [x] Step 1: Write `public/images/notes/terminal/ex1-stream-and-xxd.svg` with the following SVG markup:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="480" viewBox="0 0 960 480" role="img" aria-label="ex1.c 25-byte stream highlighting two adjacent 0x48 bytes with different roles and comparing direct terminal rendering with piping into xxd">
  <defs>
    <marker id="arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#8BD5A8"/>
    </marker>
    <marker id="arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8"/>
    </marker>
  </defs>

  <rect x="1" y="1" width="958" height="478" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">watching a byte stream draw: ex1.c (25 bytes), direct terminal vs xxd</text>

  <!-- Panel 1: Continuous 25-byte stream -->
  <rect x="28" y="60" width="904" height="176" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="84" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">1. Six printf() calls merge into one continuous 25-byte stream</text>

  <!-- Chunk 1 -->
  <rect x="46" y="100" width="128" height="52" rx="6" fill="#1E2437" stroke="#F2C47E" stroke-width="1.5"/>
  <text x="110" y="122" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">1B 5B 32 4A</text>
  <text x="110" y="140" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">\x1b[2J (4B)</text>

  <!-- Chunk 2 -->
  <rect x="182" y="100" width="164" height="52" rx="6" fill="#1E2437" stroke="#38BDF8" stroke-width="1.5"/>
  <text x="264" y="122" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">1B 5B 31 3B 31 <tspan fill="#F27A9B">48</tspan></text>
  <text x="264" y="140" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">\x1b[1;1H (6B)</text>

  <!-- Chunk 3 -->
  <rect x="354" y="100" width="96" height="52" rx="6" fill="#1E2437" stroke="#7AA2F7" stroke-width="1.5"/>
  <text x="402" y="122" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700"><tspan fill="#F27A9B">48</tspan> 69</text>
  <text x="402" y="140" text-anchor="middle" fill="#7AA2F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Hi (2B)</text>

  <!-- Chunk 4 -->
  <rect x="458" y="100" width="164" height="52" rx="6" fill="#1E2437" stroke="#38BDF8" stroke-width="1.5"/>
  <text x="540" y="122" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">1B 5B 31 3B 31 48</text>
  <text x="540" y="140" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">\x1b[1;1H (6B)</text>

  <!-- Chunk 5 -->
  <rect x="630" y="100" width="80" height="52" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="670" y="122" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">21</text>
  <text x="670" y="140" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">! (1B)</text>

  <!-- Chunk 6 -->
  <rect x="718" y="100" width="196" height="52" rx="6" fill="#1E2437" stroke="#B49CF5" stroke-width="1.5"/>
  <text x="816" y="122" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">1B 5B 33 3B 31 48</text>
  <text x="816" y="140" text-anchor="middle" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">\x1b[3;1H (6B)</text>

  <!-- Leader lines from adjacent 48 bytes -->
  <line x1="316" y1="152" x2="316" y2="170" stroke="#F27A9B" stroke-width="1.5"/>
  <line x1="388" y1="152" x2="388" y2="170" stroke="#F27A9B" stroke-width="1.5"/>

  <!-- Adjacent 48 callout -->
  <rect x="116" y="170" width="584" height="52" rx="8" fill="#1E2437" stroke="#F27A9B" stroke-width="1.2"/>
  <text x="132" y="191" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Adjacent 48 48 bytes (... 31 48 | 48 69 ...)</text>
  <text x="132" y="211" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">First 48 finishes ESC[1;1H (CSI state)   Second 48 draws 'H' (text state)</text>

  <!-- Right summary badge -->
  <rect x="718" y="170" width="196" height="52" rx="8" fill="#1E2437" stroke="#2A3150" stroke-width="1"/>
  <text x="816" y="191" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">No printf markers</text>
  <text x="816" y="211" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">1 stream, 25 bytes</text>

  <!-- Panel 2: Two views -->
  <rect x="28" y="250" width="904" height="212" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="274" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">2. Same 25 bytes, two views: interpreted screen vs raw hex dump</text>

  <!-- Source process box -->
  <rect x="46" y="318" width="164" height="96" rx="8" fill="#1E2437" stroke="#B49CF5" stroke-width="1.5"/>
  <text x="128" y="346" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">./ex1</text>
  <text x="128" y="368" text-anchor="middle" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">fflush(stdout)</text>
  <text x="128" y="392" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">25 raw bytes</text>

  <!-- Fork paths -->
  <path d="M 210 350 L 248 350 L 248 326 L 286 326" fill="none" stroke="#8BD5A8" stroke-width="2" marker-end="url(#arrow-green)"/>
  <path d="M 210 382 L 248 382 L 248 414 L 286 414" fill="none" stroke="#38BDF8" stroke-width="2" marker-end="url(#arrow-cyan)"/>

  <!-- Top branch: direct terminal -->
  <rect x="294" y="288" width="620" height="76" rx="8" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="310" y="312" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">./ex1  -&gt;  Terminal emulator interprets stream</text>
  <text x="310" y="334" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Clear screen -&gt; home -&gt; draw "Hi" -&gt; home -&gt; '!'</text>
  <text x="310" y="352" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">Final ESC[3;1H parks cursor on row 3 for shell prompt</text>

  <rect x="752" y="298" width="148" height="56" rx="6" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="764" y="318" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">row 1:</text>
  <text x="808" y="319" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">!i</text>
  <text x="764" y="342" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">row 3:</text>
  <text x="808" y="342" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">_ prompt</text>

  <!-- Bottom branch: piped to xxd -->
  <rect x="294" y="376" width="620" height="76" rx="8" fill="#1E2437" stroke="#38BDF8" stroke-width="1.5"/>
  <text x="310" y="398" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">./ex1 | xxd  -&gt;  Pipe exposes raw bytes before interpretation</text>
  <text x="310" y="420" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">00000000: 1b5b 324a 1b5b 313b 3148 4869 1b5b 313b  .[2J.[1;1HHi.[1;</text>
  <text x="310" y="439" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">00000010: 3148 211b 5b33 3b31 48                   1H!.[3;1H</text>
</svg>
```

- [x] Step 2: Run `xmllint --noout public/images/notes/terminal/ex1-stream-and-xxd.svg && rsvg-convert public/images/notes/terminal/ex1-stream-and-xxd.svg -o /tmp/ex1-stream-and-xxd.png`
- [x] Step 3: Read `/tmp/ex1-stream-and-xxd.png` to verify zero overlapping or clipped text, adjust coordinates if needed, and re-run Step 2.
- [x] Step 4: Commit `public/images/notes/terminal/ex1-stream-and-xxd.svg`.

### Task 3: Create CR/LF and terminal driver translation SVG → verify: `xmllint --noout public/images/notes/terminal/cr-lf-driver-translation.svg` and `rsvg-convert public/images/notes/terminal/cr-lf-driver-translation.svg -o /tmp/cr-lf-driver-translation.png` exit 0 and `/tmp/cr-lf-driver-translation.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/cr-lf-driver-translation.svg`

- [x] Step 1: Write `public/images/notes/terminal/cr-lf-driver-translation.svg` with the following SVG markup:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="500" viewBox="0 0 960 500" role="img" aria-label="Comparing carriage return 0x0D and line feed 0x0A in ex2.c across normal OS terminal driver translation, disabled translation, and piping into xxd">
  <defs>
    <marker id="arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#8BD5A8"/>
    </marker>
    <marker id="arrow-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#F27A9B"/>
    </marker>
    <marker id="arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8"/>
    </marker>
  </defs>

  <rect x="1" y="1" width="958" height="498" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">single-byte cursor moves: \r vs \n and os terminal driver translation</text>

  <!-- Panel 1: ex2.c sequence and movement reference -->
  <rect x="28" y="60" width="904" height="156" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="84" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">1. ex2.c stream:  Hello  \r  J  \n  world</text>

  <!-- 5 step cards -->
  <rect x="46" y="100" width="98" height="58" rx="6" fill="#1E2437" stroke="#7AA2F7" stroke-width="1.2"/>
  <text x="95" y="124" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">Hello</text>
  <text x="95" y="144" text-anchor="middle" fill="#7AA2F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">col 1 -&gt; 6</text>

  <rect x="154" y="100" width="98" height="58" rx="6" fill="#1E2437" stroke="#F2C47E" stroke-width="1.5"/>
  <text x="203" y="124" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">0D (\r)</text>
  <text x="203" y="144" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">col -&gt; 1</text>

  <rect x="262" y="100" width="98" height="58" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="311" y="124" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">4A (J)</text>
  <text x="311" y="144" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">col 1 -&gt; 2</text>

  <rect x="370" y="100" width="98" height="58" rx="6" fill="#1E2437" stroke="#F27A9B" stroke-width="1.5"/>
  <text x="419" y="124" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">0A (\n)</text>
  <text x="419" y="144" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">row + 1</text>

  <rect x="478" y="100" width="98" height="58" rx="6" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="527" y="124" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">world</text>
  <text x="527" y="144" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">at cursor</text>

  <text x="46" y="184" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">After 'J' replaces 'H' ("Jello"), the cursor rests at row 1, col 2.</text>
  <text x="46" y="201" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Where "world" lands depends on what happens to the single 0A byte.</text>

  <!-- Right reference card -->
  <rect x="598" y="96" width="316" height="106" rx="8" fill="#1E2437" stroke="#2A3150" stroke-width="1"/>
  <text x="614" y="118" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Byte cost and movement</text>
  <text x="614" y="142" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">0D  \r        1B  col 1, same row</text>
  <text x="614" y="164" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">0A  \n        1B  down 1 row, same col</text>
  <text x="614" y="186" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">ESC[1;1H      6B  row 1, col 1 (abs)</text>

  <!-- Panel 2: Three paths for 0A -->
  <rect x="28" y="230" width="904" height="252" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="254" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">2. Three paths for the single 0A byte emitted by ex2.c</text>

  <!-- Row A: Terminal driver ON -->
  <rect x="46" y="270" width="868" height="60" rx="8" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.2"/>
  <text x="62" y="295" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">A. Driver ON (default)</text>
  <text x="62" y="315" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">./ex2 in terminal</text>

  <rect x="256" y="284" width="46" height="32" rx="5" fill="#0B0F19" stroke="#F27A9B" stroke-width="1.2"/>
  <text x="279" y="305" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">0A</text>
  <line x1="306" y1="300" x2="332" y2="300" stroke="#8BD5A8" stroke-width="2" marker-end="url(#arrow-green)"/>

  <rect x="340" y="280" width="184" height="40" rx="6" fill="#0B0F19" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="432" y="297" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">OS terminal driver</text>
  <text x="432" y="313" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">translates 0A -&gt; 0D 0A</text>
  <line x1="528" y1="300" x2="554" y2="300" stroke="#8BD5A8" stroke-width="2" marker-end="url(#arrow-green)"/>

  <rect x="562" y="284" width="66" height="32" rx="5" fill="#0B0F19" stroke="#8BD5A8" stroke-width="1.2"/>
  <text x="595" y="305" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">0D 0A</text>
  <line x1="632" y1="300" x2="658" y2="300" stroke="#8BD5A8" stroke-width="2" marker-end="url(#arrow-green)"/>

  <rect x="666" y="278" width="234" height="44" rx="6" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="680" y="296" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Jello</text>
  <text x="680" y="314" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">world</text>
  <text x="744" y="314" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">starts at col 1</text>

  <!-- Row B: Translation OFF -->
  <rect x="46" y="342" width="868" height="60" rx="8" fill="#1E2437" stroke="#F27A9B" stroke-width="1.2"/>
  <text x="62" y="367" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">B. Translation OFF</text>
  <text x="62" y="387" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">raw LF hits emulator</text>

  <rect x="256" y="356" width="46" height="32" rx="5" fill="#0B0F19" stroke="#F27A9B" stroke-width="1.2"/>
  <text x="279" y="377" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">0A</text>
  <line x1="306" y1="372" x2="332" y2="372" stroke="#F27A9B" stroke-width="2" marker-end="url(#arrow-red)"/>

  <rect x="340" y="352" width="184" height="40" rx="6" fill="#0B0F19" stroke="#8C93BA" stroke-width="1.2" stroke-dasharray="5 3"/>
  <text x="432" y="369" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">no translation</text>
  <text x="432" y="385" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">column 2 is preserved</text>
  <line x1="528" y1="372" x2="554" y2="372" stroke="#F27A9B" stroke-width="2" marker-end="url(#arrow-red)"/>

  <rect x="562" y="356" width="66" height="32" rx="5" fill="#0B0F19" stroke="#F27A9B" stroke-width="1.2"/>
  <text x="595" y="377" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">0A</text>
  <line x1="632" y1="372" x2="658" y2="372" stroke="#F27A9B" stroke-width="2" marker-end="url(#arrow-red)"/>

  <rect x="666" y="350" width="234" height="44" rx="6" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="680" y="368" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Jello</text>
  <text x="680" y="386" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700"><tspan fill="#8C93BA">.</tspan>world</text>
  <text x="744" y="386" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">col 2 (1 space)</text>

  <!-- Row C: Piped to xxd -->
  <rect x="46" y="414" width="868" height="54" rx="8" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="62" y="437" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">C. ./ex2 | xxd</text>
  <text x="62" y="455" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">pipe skips driver</text>

  <rect x="256" y="425" width="46" height="32" rx="5" fill="#0B0F19" stroke="#F27A9B" stroke-width="1.2"/>
  <text x="279" y="446" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">0A</text>
  <line x1="306" y1="441" x2="332" y2="441" stroke="#38BDF8" stroke-width="2" marker-end="url(#arrow-cyan)"/>

  <rect x="340" y="423" width="184" height="36" rx="6" fill="#0B0F19" stroke="#38BDF8" stroke-width="1.2" stroke-dasharray="5 3"/>
  <text x="432" y="445" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">kernel pipe (no tty)</text>
  <line x1="528" y1="441" x2="554" y2="441" stroke="#38BDF8" stroke-width="2" marker-end="url(#arrow-cyan)"/>

  <rect x="562" y="425" width="66" height="32" rx="5" fill="#0B0F19" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="595" y="446" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">0A</text>
  <line x1="632" y1="441" x2="658" y2="441" stroke="#38BDF8" stroke-width="2" marker-end="url(#arrow-cyan)"/>

  <rect x="666" y="421" width="234" height="40" rx="6" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="680" y="438" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">... 4a <tspan fill="#38BDF8" font-weight="700">0a</tspan> 77 6f ...</text>
  <text x="680" y="454" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">single 0a in dump, no 0d</text>
</svg>
```

- [x] Step 2: Run `xmllint --noout public/images/notes/terminal/cr-lf-driver-translation.svg && rsvg-convert public/images/notes/terminal/cr-lf-driver-translation.svg -o /tmp/cr-lf-driver-translation.png`
- [x] Step 3: Read `/tmp/cr-lf-driver-translation.png` to verify zero overlapping or clipped text, adjust coordinates if needed, and re-run Step 2.
- [x] Step 4: Commit `public/images/notes/terminal/cr-lf-driver-translation.svg`.

### Task 4: Create output buffering and syscalls SVG → verify: `xmllint --noout public/images/notes/terminal/output-buffering-syscalls.svg` and `rsvg-convert public/images/notes/terminal/output-buffering-syscalls.svg -o /tmp/output-buffering-syscalls.png` exit 0 and `/tmp/output-buffering-syscalls.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/output-buffering-syscalls.svg`

- [x] Step 1: Write `public/images/notes/terminal/output-buffering-syscalls.svg` with the following SVG markup:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="490" viewBox="0 0 960 490" role="img" aria-label="Comparing six unbuffered write system calls against buffering 25 bytes into buf[256] for one write call, plus stdout piped to xxd while stderr prints to the terminal">
  <defs>
    <marker id="arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8"/>
    </marker>
    <marker id="arrow-yellow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#F2C47E"/>
    </marker>
  </defs>

  <rect x="1" y="1" width="958" height="488" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">output buffering: 6 write() syscalls vs 1 write() syscall (25 bytes)</text>

  <!-- Panel 1: Unbuffered vs Buffered -->
  <rect x="28" y="60" width="904" height="218" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="84" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">1. Same 25 bytes sent, fewer system calls</text>

  <!-- Left box: Unbuffered -->
  <rect x="46" y="98" width="380" height="164" rx="8" fill="#1E2437" stroke="#F27A9B" stroke-width="1.5"/>
  <text x="62" y="120" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Unbuffered: 6 write() calls</text>
  <text x="62" y="142" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">1. write(1, "\x1b[2J", 4)    -&gt;  4B</text>
  <text x="62" y="160" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">2. write(1, "\x1b[1;1H", 6)  -&gt;  6B</text>
  <text x="62" y="178" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">3. write(1, "Hi", 2)         -&gt;  2B</text>
  <text x="62" y="196" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">4. write(1, "\x1b[1;1H", 6)  -&gt;  6B</text>
  <text x="62" y="214" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">5. write(1, "!", 1)          -&gt;  1B</text>
  <text x="62" y="232" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">6. write(1, "\x1b[3;1H", 6)  -&gt;  6B</text>
  <text x="62" y="252" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Total: 25 bytes, 6 kernel syscalls</text>

  <!-- Right box: Buffered -->
  <rect x="444" y="98" width="470" height="164" rx="8" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="460" y="120" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Buffered (buffer.c): put() into buf[256], 1 write()</text>

  <!-- Memory buffer bar (x=460..898, total width 438) -->
  <rect x="460" y="136" width="70" height="44" rx="4" fill="#0B0F19" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="495" y="155" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">[2J</text>
  <text x="495" y="171" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">4B</text>

  <rect x="530" y="136" width="96" height="44" rx="4" fill="#0B0F19" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="578" y="155" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">[1;1H</text>
  <text x="578" y="171" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">6B</text>

  <rect x="626" y="136" width="48" height="44" rx="4" fill="#0B0F19" stroke="#7AA2F7" stroke-width="1.2"/>
  <text x="650" y="155" text-anchor="middle" fill="#7AA2F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Hi</text>
  <text x="650" y="171" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">2B</text>

  <rect x="674" y="136" width="96" height="44" rx="4" fill="#0B0F19" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="722" y="155" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">[1;1H</text>
  <text x="722" y="171" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">6B</text>

  <rect x="770" y="136" width="36" height="44" rx="4" fill="#0B0F19" stroke="#8BD5A8" stroke-width="1.2"/>
  <text x="788" y="155" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">!</text>
  <text x="788" y="171" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">1B</text>

  <rect x="806" y="136" width="92" height="44" rx="4" fill="#0B0F19" stroke="#B49CF5" stroke-width="1.2"/>
  <text x="852" y="155" text-anchor="middle" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">[3;1H</text>
  <text x="852" y="171" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">6B</text>

  <text x="460" y="200" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">len: 4 -&gt; 10 -&gt; 12 -&gt; 18 -&gt; 19 -&gt; 25 bytes (copied in RAM)</text>

  <rect x="460" y="214" width="438" height="34" rx="6" fill="#0B0F19" stroke="#8BD5A8" stroke-width="1.2"/>
  <text x="679" y="235" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">write(STDOUT_FILENO, buf, 25)  -&gt;  1 syscall, 25B</text>

  <!-- Panel 2: stdout vs stderr when piped -->
  <rect x="28" y="292" width="904" height="180" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="316" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">2. Inspecting ./buffer | xxd  (stdout piped, stderr stays on screen)</text>

  <!-- Process box -->
  <rect x="46" y="332" width="184" height="86" rx="8" fill="#1E2437" stroke="#B49CF5" stroke-width="1.5"/>
  <text x="138" y="362" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">./buffer</text>
  <text x="138" y="384" text-anchor="middle" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">buf[256], len = 25</text>
  <text x="138" y="404" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">write(1) + fprintf(2)</text>

  <!-- stdout arrow -->
  <line x1="234" y1="354" x2="340" y2="354" stroke="#38BDF8" stroke-width="2" marker-end="url(#arrow-cyan)"/>
  <text x="287" y="346" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">1: stdout</text>

  <!-- stderr arrow -->
  <line x1="234" y1="398" x2="340" y2="398" stroke="#F2C47E" stroke-width="2" marker-end="url(#arrow-yellow)"/>
  <text x="287" y="390" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">2: stderr</text>

  <!-- stdout destination -->
  <rect x="348" y="332" width="566" height="40" rx="6" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="364" y="357" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Pipe -&gt; xxd</text>
  <text x="466" y="357" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">0x00 (16 bytes) + 0x10 (9 bytes) = 25 raw bytes</text>

  <!-- stderr destination -->
  <rect x="348" y="380" width="566" height="40" rx="6" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="364" y="405" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Terminal</text>
  <text x="466" y="405" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">buffered 25 bytes, write sent 25</text>

  <!-- Bottom takeaway -->
  <rect x="46" y="432" width="868" height="28" rx="6" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="480" y="450" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">
    <tspan fill="#8BD5A8">Buffering</tspan>
    <tspan fill="#D8D9F7"> cuts syscalls (6 -&gt; 1), keeps 25 bytes. </tspan>
    <tspan fill="#38BDF8">Fewer instructions</tspan>
    <tspan fill="#D8D9F7"> cut bytes.</tspan>
  </text>
</svg>
```

- [x] Step 2: Run `xmllint --noout public/images/notes/terminal/output-buffering-syscalls.svg && rsvg-convert public/images/notes/terminal/output-buffering-syscalls.svg -o /tmp/output-buffering-syscalls.png`
- [x] Step 3: Read `/tmp/output-buffering-syscalls.png` to verify zero overlapping or clipped text, adjust coordinates if needed, and re-run Step 2.
- [x] Step 4: Commit `public/images/notes/terminal/output-buffering-syscalls.svg`.

### Task 5: Embed all four SVGs in 02-escape-sequences.md and verify build, tests, and size budget → verify: `npm run build && npm test && npm run size` exits 0 and `node` check confirms every `/images/notes/terminal/*.svg` referenced in `src/content/notes/terminal/02-escape-sequences.md` exists under `public/` with matching dimensions

**Blocked by:** Task 1, Task 2, Task 3, Task 4

**Files:**
- Modify: `src/content/notes/terminal/02-escape-sequences.md:118-123`
- Modify: `src/content/notes/terminal/02-escape-sequences.md:222-226`
- Modify: `src/content/notes/terminal/02-escape-sequences.md:325-329`
- Modify: `src/content/notes/terminal/02-escape-sequences.md:544-548`

- [x] Step 1: Insert the four lazy `<img>` tags in `src/content/notes/terminal/02-escape-sequences.md`:

After line 119 (`A write is a way to deliver bytes. An escape sequence is a structure within those bytes. They are different things.`):

```html
<img width="960" height="480" alt="Anatomy of the CSI escape sequence ESC[3;4H and a step-by-step trace of H i ESC[1;1H ! showing parser state, cursor coordinates, and cell overwrite producing !i." src="/images/notes/terminal/csi-parser-and-cursor.svg" loading="lazy" decoding="async" />
```

After line 223 (`Together, the two views connect the visible screen to the bytes that produced it.`):

```html
<img width="960" height="480" alt="Six printf calls in ex1.c merging into one 25-byte stream with two adjacent 0x48 bytes serving different roles, compared across direct terminal rendering and piping to xxd." src="/images/notes/terminal/ex1-stream-and-xxd.svg" loading="lazy" decoding="async" />
```

After line 326 (`This distinction separates two useful questions: what bytes did the program produce, and what bytes ultimately reached the terminal emulator?`):

```html
<img width="960" height="500" alt="How carriage return 0x0D and line feed 0x0A behave in ex2.c across default OS terminal driver translation to 0D 0A, disabled translation leaving world shifted to column 2, and piping to xxd." src="/images/notes/terminal/cr-lf-driver-translation.svg" loading="lazy" decoding="async" />
```

After line 545 (`Both techniques are important, and we will use them together when building our terminal rendering engine.`):

```html
<img width="960" height="490" alt="Comparing six unbuffered write system calls against buffering 25 bytes in buf[256] for one write call, and showing stdout piped to xxd while stderr stays on the terminal." src="/images/notes/terminal/output-buffering-syscalls.svg" loading="lazy" decoding="async" />
```

- [x] Step 2: Run `node -e 'import("node:fs").then(fs => { const md = fs.readFileSync("src/content/notes/terminal/02-escape-sequences.md", "utf8"); const imgs = [...md.matchAll(/<img width="(\d+)" height="(\d+)"[^>]+src="(\/images\/notes\/terminal\/[^"]+\.svg)"/g)]; if (imgs.length < 4) process.exit(1); for (const [, w, h, src] of imgs) { const svg = fs.readFileSync("public" + src, "utf8"); if (!svg.includes(`width="${w}"`) || !svg.includes(`height="${h}"`)) process.exit(1); } })'`
- [x] Step 3: Run `npm run build && npm test && npm run size`
- [x] Step 4: Commit `src/content/notes/terminal/02-escape-sequences.md`.
