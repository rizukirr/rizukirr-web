# terminal-part-4-visuals: Implementation Plan

**Spec:** docs/specs/2026-11-29-terminal-part-4-visuals-design.md
**Goal:** Replace the major ASCII diagrams across all four sections of `src/content/notes/terminal/04-escape-sequence-part-3.md` with eight standalone 960px dark-theme SVG diagrams matching Parts 1 to 3.
**Architecture:** Eight independent SVG assets live under `public/images/notes/terminal/` using the terminal window chrome, `JetBrains Mono` typography, `tokens.css` palette, and explicit `x` coordinates for tabular columns. `src/content/notes/terminal/04-escape-sequence-part-3.md` embeds them via lazy `<img>` tags without altering Astro layouts, CSS, C code samples, or markdown tables.

## Global constraints

- Zero new runtime or dev dependencies.
- Reuse the exact visual language of Parts 1 to 3 SVGs (`public/images/notes/terminal/*.svg`) and `src/styles/tokens.css`.
- Use explicit `x` coordinates for aligned columns inside SVG `<text>` elements instead of consecutive spaces.
- Embed SVGs via lazy `<img>` tags so HTML size stays inside the 30KB gzipped budget enforced by `scripts/size.mjs`.
- Run limits: at most 3 verify rounds, at most $0 on paid runs.

### Task 1: Create CUP, CHA, and CUF comparison SVG → verify: `xmllint --noout public/images/notes/terminal/cup-cha-cuf-comparison.svg` and `rsvg-convert public/images/notes/terminal/cup-cha-cuf-comparison.svg -o /tmp/cup-cha-cuf-comparison.png` exit 0 and `/tmp/cup-cha-cuf-comparison.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/cup-cha-cuf-comparison.svg`

- [x] Step 1: Write `public/images/notes/terminal/cup-cha-cuf-comparison.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="440" viewBox="0 0 960 440" role="img" aria-label="Comparing CUP ESC[5;13H (7 bytes), CHA ESC[13G (5 bytes), and CUF ESC[3C (4 bytes) to move from row 5 column 10 to column 13">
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
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">same destination, different byte costs: cup vs cha vs cuf</text>

  <!-- Panel 1: Row 5 cell strip -->
  <rect x="28" y="60" width="904" height="146" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="84" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">1. Row 5: cursor sits at column 10 and needs column 13 (distance +3)</text>

  <text x="46" y="136" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Row 5</text>

  <!-- Columns 7..14 (8 cells, step 96, x=116..884) -->
  <g font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" fill="#8C93BA" text-anchor="middle">
    <text x="156" y="108">7</text><text x="252" y="108">8</text><text x="348" y="108">9</text>
    <text x="444" y="108" fill="#F2C47E" font-weight="700">10</text>
    <text x="540" y="108">11</text><text x="636" y="108">12</text>
    <text x="732" y="108" fill="#8BD5A8" font-weight="700">13</text>
    <text x="828" y="108">14</text>
  </g>

  <rect x="116" y="116" width="80" height="32" rx="5" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="156" y="136" text-anchor="middle" fill="#2A3150" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">.</text>
  <rect x="212" y="116" width="80" height="32" rx="5" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="252" y="136" text-anchor="middle" fill="#2A3150" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">.</text>
  <rect x="308" y="116" width="80" height="32" rx="5" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="348" y="136" text-anchor="middle" fill="#2A3150" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">.</text>

  <rect x="404" y="116" width="80" height="32" rx="5" fill="#1E2437" stroke="#F2C47E" stroke-width="1.8"/>
  <rect x="438" y="125" width="12" height="14" rx="1" fill="#F2C47E"/>

  <rect x="500" y="116" width="80" height="32" rx="5" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="540" y="136" text-anchor="middle" fill="#2A3150" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">.</text>
  <rect x="596" y="116" width="80" height="32" rx="5" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="636" y="136" text-anchor="middle" fill="#2A3150" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">.</text>

  <rect x="692" y="116" width="80" height="32" rx="5" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.8" stroke-dasharray="4 3"/>
  <text x="732" y="136" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">target</text>

  <rect x="788" y="116" width="80" height="32" rx="5" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="828" y="136" text-anchor="middle" fill="#2A3150" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">.</text>

  <!-- Move bracket -->
  <path d="M 444 152 L 444 178 L 732 178 L 732 154" fill="none" stroke="#38BDF8" stroke-width="2" marker-end="url(#arrow-cyan)"/>
  <rect x="518" y="166" width="140" height="22" rx="4" fill="#0F1422"/>
  <text x="588" y="181" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">move right 3 cols</text>
  <text x="116" y="181" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">current: (row 5, col 10)</text>

  <!-- Panel 2: Three command cards -->
  <rect x="28" y="220" width="904" height="202" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="244" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">2. Three valid commands that reach (row 5, col 13)</text>

  <!-- Card 1: CUP -->
  <rect x="46" y="260" width="276" height="144" rx="8" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="64" y="284" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">CUP (row + col)</text>
  <text x="256" y="284" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">7 bytes</text>
  <text x="64" y="314" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="15" font-weight="700">ESC[5;13H</text>
  <text x="64" y="340" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Absolute row and column</text>
  <text x="64" y="360" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Needs no cached state</text>
  <text x="64" y="388" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">Default: ESC[H -&gt; (1, 1)</text>

  <!-- Card 2: CHA -->
  <rect x="342" y="260" width="276" height="144" rx="8" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="360" y="284" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">CHA (column only)</text>
  <text x="552" y="284" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">5 bytes</text>
  <text x="360" y="314" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="15" font-weight="700">ESC[13G</text>
  <text x="360" y="340" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Absolute column, same row</text>
  <text x="360" y="360" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Needs known current row</text>
  <text x="360" y="388" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">Default: ESC[G (or \r 1B) -&gt; col 1</text>

  <!-- Card 3: CUF -->
  <rect x="638" y="260" width="276" height="144" rx="8" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="656" y="284" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">CUF (relative right)</text>
  <text x="848" y="284" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">4 bytes</text>
  <text x="656" y="314" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="15" font-weight="700">ESC[3C</text>
  <text x="656" y="340" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Relative distance forward</text>
  <text x="656" y="360" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Needs exact row and col</text>
  <text x="656" y="388" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">Default: ESC[C -&gt; right 1 col</text>
</svg>
```

- [x] Step 2: Run `xmllint --noout public/images/notes/terminal/cup-cha-cuf-comparison.svg && rsvg-convert public/images/notes/terminal/cup-cha-cuf-comparison.svg -o /tmp/cup-cha-cuf-comparison.png`
- [x] Step 3: Read `/tmp/cup-cha-cuf-comparison.png` to verify alignment and zero overlaps, adjust if needed, and re-run Step 2.
- [x] Step 4: Commit `public/images/notes/terminal/cup-cha-cuf-comparison.svg`.

### Task 2: Create cursor cache and decision tree SVG → verify: `xmllint --noout public/images/notes/terminal/cursor-cache-and-decision-tree.svg` and `rsvg-convert public/images/notes/terminal/cursor-cache-and-decision-tree.svg -o /tmp/cursor-cache-and-decision-tree.png` exit 0 and `/tmp/cursor-cache-and-decision-tree.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/cursor-cache-and-decision-tree.svg`

- [x] Step 1: Write `public/images/notes/terminal/cursor-cache-and-decision-tree.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="470" viewBox="0 0 960 470" role="img" aria-label="Renderer cursor cache updating x=9 y=4 to x=12 y=4 after emitting ESC[3C, and decision tree selecting valid cursor movement commands">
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

  <rect x="1" y="1" width="958" height="468" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">cursor cache: predicting terminal state to unlock shorter commands</text>

  <!-- Panel 1: Cursor cache update loop -->
  <rect x="28" y="60" width="904" height="136" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="84" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">1. Renderer predicts cursor state without querying the terminal</text>

  <rect x="46" y="102" width="236" height="76" rx="8" fill="#1E2437" stroke="#B49CF5" stroke-width="1.2"/>
  <text x="64" y="126" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Renderer cache (before)</text>
  <text x="64" y="148" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">x = 9, y = 4</text>
  <text x="64" y="166" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">0-based (row 5, col 10)</text>

  <line x1="282" y1="140" x2="358" y2="140" stroke="#38BDF8" stroke-width="2" marker-end="url(#arrow-cyan)"/>
  <text x="320" y="130" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">ESC[3C</text>

  <rect x="366" y="102" width="236" height="76" rx="8" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="384" y="126" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Terminal emulator</text>
  <text x="384" y="148" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Advances cursor right 3</text>
  <text x="384" y="166" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">No response read needed</text>

  <line x1="602" y1="140" x2="670" y2="140" stroke="#8BD5A8" stroke-width="2" marker-end="url(#arrow-green)"/>
  <text x="636" y="130" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">update</text>

  <rect x="678" y="102" width="236" height="76" rx="8" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="696" y="126" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Renderer cache (after)</text>
  <text x="696" y="148" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">x = 12, y = 4</text>
  <text x="696" y="166" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">Ready for next move check</text>

  <!-- Panel 2: Allowed commands decision tree -->
  <rect x="28" y="210" width="904" height="242" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="234" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">2. Which movement commands are allowed?</text>

  <!-- Q1 -->
  <rect x="46" y="256" width="174" height="52" rx="8" fill="#1E2437" stroke="#B49CF5" stroke-width="1.2"/>
  <text x="133" y="279" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Cursor known?</text>
  <text x="133" y="297" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">(cx &gt;= 0 &amp;&amp; cy &gt;= 0)</text>

  <!-- Q1 No -> CUP -->
  <line x1="133" y1="308" x2="133" y2="378" stroke="#F2C47E" stroke-width="1.8" marker-end="url(#arrow-yellow)"/>
  <text x="148" y="346" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10" font-weight="700">No</text>
  <rect x="46" y="386" width="174" height="44" rx="6" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="133" y="405" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Use CUP</text>
  <text x="133" y="421" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">establishes known state</text>

  <!-- Q1 Yes -> Q2 -->
  <line x1="220" y1="282" x2="262" y2="282" stroke="#8BD5A8" stroke-width="1.8" marker-end="url(#arrow-green)"/>
  <text x="241" y="274" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10" font-weight="700">Yes</text>

  <!-- Q2 -->
  <rect x="270" y="256" width="174" height="52" rx="8" fill="#1E2437" stroke="#B49CF5" stroke-width="1.2"/>
  <text x="357" y="279" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Same row?</text>
  <text x="357" y="297" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">(cy == ty)</text>

  <!-- Q2 No -> CUP -->
  <line x1="357" y1="308" x2="357" y2="378" stroke="#F2C47E" stroke-width="1.8" marker-end="url(#arrow-yellow)"/>
  <text x="372" y="346" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10" font-weight="700">No</text>
  <rect x="270" y="386" width="174" height="44" rx="6" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="357" y="405" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Use CUP</text>
  <text x="357" y="421" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">row must change</text>

  <!-- Q2 Yes -> Q3 -->
  <line x1="444" y1="282" x2="486" y2="282" stroke="#8BD5A8" stroke-width="1.8" marker-end="url(#arrow-green)"/>
  <text x="465" y="274" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10" font-weight="700">Yes</text>

  <!-- Q3 -->
  <rect x="494" y="256" width="174" height="52" rx="8" fill="#1E2437" stroke="#B49CF5" stroke-width="1.2"/>
  <text x="581" y="279" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Same column?</text>
  <text x="581" y="297" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">(cx == tx)</text>

  <!-- Q3 Yes -> 0 bytes -->
  <line x1="581" y1="308" x2="581" y2="378" stroke="#8BD5A8" stroke-width="1.8" marker-end="url(#arrow-green)"/>
  <text x="596" y="346" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10" font-weight="700">Yes</text>
  <rect x="494" y="386" width="174" height="44" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="581" y="405" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">No move (0B)</text>
  <text x="581" y="421" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">already there</text>

  <!-- Q3 No -> Q4 -->
  <line x1="668" y1="282" x2="710" y2="282" stroke="#38BDF8" stroke-width="1.8" marker-end="url(#arrow-cyan)"/>
  <text x="689" y="274" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10" font-weight="700">No</text>

  <!-- Q4 -->
  <rect x="718" y="256" width="196" height="52" rx="8" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="816" y="279" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Target to the right?</text>
  <text x="816" y="297" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">(tx &gt; cx)</text>

  <!-- Q4 outcomes -->
  <line x1="772" y1="308" x2="772" y2="334" stroke="#38BDF8" stroke-width="1.8" marker-end="url(#arrow-cyan)"/>
  <text x="756" y="324" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10" font-weight="700">No</text>
  <rect x="718" y="340" width="196" height="38" rx="6" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="816" y="363" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">No: CR (col 1), CHA, CUP</text>

  <rect x="718" y="388" width="196" height="42" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="816" y="407" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Yes: CUF, CHA, CUP</text>
  <text x="816" y="422" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">pick shortest byte count</text>
</svg>
```

- [x] Step 2: Run `xmllint --noout public/images/notes/terminal/cursor-cache-and-decision-tree.svg && rsvg-convert public/images/notes/terminal/cursor-cache-and-decision-tree.svg -o /tmp/cursor-cache-and-decision-tree.png`
- [x] Step 3: Read `/tmp/cursor-cache-and-decision-tree.png` to verify alignment and zero overlaps, adjust if needed, and re-run Step 2.
- [x] Step 4: Commit `public/images/notes/terminal/cursor-cache-and-decision-tree.svg`.

### Task 3: Create three builders comparison SVG → verify: `xmllint --noout public/images/notes/terminal/three-builders-comparison.svg` and `rsvg-convert public/images/notes/terminal/three-builders-comparison.svg -o /tmp/three-builders-comparison.png` exit 0 and `/tmp/three-builders-comparison.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/three-builders-comparison.svg`

- [x] Step 1: Write `public/images/notes/terminal/three-builders-comparison.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="440" viewBox="0 0 960 440" role="img" aria-label="Comparing CUP ESC[40;13H, CHA ESC[13G, and CUF ESC[3C byte structures and running all three builders into separate buffers to compare lengths">
  <defs>
    <marker id="arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8"/>
    </marker>
    <marker id="arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#8BD5A8"/>
    </marker>
  </defs>

  <rect x="1" y="1" width="958" height="438" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">building cup, cha, and cuf: position vs distance and side-by-side comparison</text>

  <!-- Panel 1: Position vs Distance anatomy -->
  <rect x="28" y="60" width="904" height="162" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="84" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">1. Position (x + 1) vs Distance (tx - cx) at row 40, col 10 -&gt; col 13</text>

  <!-- CUP -->
  <rect x="46" y="100" width="276" height="104" rx="8" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="64" y="122" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">cup(buf, 12, 39)</text>
  <text x="266" y="122" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">8B</text>
  <text x="64" y="150" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">ESC [ <tspan fill="#F2C47E">40;13</tspan> H</text>
  <text x="64" y="176" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">row = 39 + 1, col = 12 + 1</text>
  <text x="64" y="194" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">encodes full 1-based position</text>

  <!-- CHA -->
  <rect x="342" y="100" width="276" height="104" rx="8" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="360" y="122" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">cha(buf, 12)</text>
  <text x="562" y="122" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">5B</text>
  <text x="360" y="150" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">ESC [ <tspan fill="#38BDF8">13</tspan> G</text>
  <text x="360" y="176" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">col = 12 + 1 (drops row)</text>
  <text x="360" y="194" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">encodes 1-based column only</text>

  <!-- CUF -->
  <rect x="638" y="100" width="276" height="104" rx="8" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="656" y="122" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">cuf(buf, 3)</text>
  <text x="858" y="122" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">4B</text>
  <text x="656" y="150" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">ESC [ <tspan fill="#8BD5A8">3</tspan> C</text>
  <text x="656" y="176" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">n = 12 - 9 = 3 (no +1!)</text>
  <text x="656" y="194" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">encodes relative column count</text>

  <!-- Panel 2: Comparing the three builders -->
  <rect x="28" y="236" width="904" height="186" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="260" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">2. Comparing candidate builders without executing them on the terminal</text>

  <!-- Source -->
  <rect x="46" y="302" width="160" height="72" rx="8" fill="#1E2437" stroke="#B49CF5" stroke-width="1.2"/>
  <text x="126" y="330" text-anchor="middle" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Target move</text>
  <text x="126" y="352" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">(cx,cy) -&gt; (tx,ty)</text>

  <!-- 3 parallel paths -->
  <path d="M 206 318 L 244 318 L 244 294 L 284 294" fill="none" stroke="#38BDF8" stroke-width="1.8" marker-end="url(#arrow-cyan)"/>
  <line x1="206" y1="338" x2="284" y2="338" stroke="#38BDF8" stroke-width="1.8" marker-end="url(#arrow-cyan)"/>
  <path d="M 206 358 L 244 358 L 244 382 L 284 382" fill="none" stroke="#38BDF8" stroke-width="1.8" marker-end="url(#arrow-cyan)"/>

  <!-- Buffers A, B, C -->
  <rect x="292" y="276" width="388" height="34" rx="6" fill="#1E2437" stroke="#F2C47E" stroke-width="1"/>
  <text x="308" y="297" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Buffer A (CUP)</text>
  <text x="454" y="297" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">ESC[40;13H</text>
  <text x="614" y="297" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">len = 8</text>

  <rect x="292" y="321" width="388" height="34" rx="6" fill="#1E2437" stroke="#38BDF8" stroke-width="1"/>
  <text x="308" y="342" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Buffer B (CHA)</text>
  <text x="454" y="342" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">ESC[13G</text>
  <text x="614" y="342" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">len = 5</text>

  <rect x="292" y="366" width="388" height="34" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="308" y="387" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Buffer C (CUF)</text>
  <text x="454" y="387" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">ESC[3C</text>
  <text x="614" y="387" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">len = 4</text>

  <!-- Merge to result -->
  <path d="M 680 294 L 710 294 L 710 338 L 740 338" fill="none" stroke="#8BD5A8" stroke-width="1.8"/>
  <line x1="680" y1="338" x2="740" y2="338" stroke="#8BD5A8" stroke-width="1.8" marker-end="url(#arrow-green)"/>
  <path d="M 680 382 L 710 382 L 710 338 L 740 338" fill="none" stroke="#8BD5A8" stroke-width="1.8"/>

  <rect x="748" y="294" width="166" height="88" rx="8" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="831" y="320" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Compare lengths</text>
  <text x="831" y="344" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">CUF wins (4B)</text>
  <text x="831" y="366" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">50% smaller than CUP</text>
</svg>
```

- [x] Step 2: Run `xmllint --noout public/images/notes/terminal/three-builders-comparison.svg && rsvg-convert public/images/notes/terminal/three-builders-comparison.svg -o /tmp/three-builders-comparison.png`
- [x] Step 3: Read `/tmp/three-builders-comparison.png` to verify alignment and zero overlaps, adjust if needed, and re-run Step 2.
- [x] Step 4: Commit `public/images/notes/terminal/three-builders-comparison.svg`.

### Task 4: Create best_move optimizer flow SVG → verify: `xmllint --noout public/images/notes/terminal/best-move-optimizer-flow.svg` and `rsvg-convert public/images/notes/terminal/best-move-optimizer-flow.svg -o /tmp/best-move-optimizer-flow.png` exit 0 and `/tmp/best-move-optimizer-flow.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/best-move-optimizer-flow.svg`

- [x] Step 1: Write `public/images/notes/terminal/best-move-optimizer-flow.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="480" viewBox="0 0 960 480" role="img" aria-label="best_move optimizer six-step decision flow from 0-byte no-op through CUP fallback, CR, CHA, and CUF with strict less-than tie-breaking, plus pointer-to-pointer output and cost comparison">
  <defs>
    <marker id="arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8"/>
    </marker>
    <marker id="arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#8BD5A8"/>
    </marker>
  </defs>

  <rect x="1" y="1" width="958" height="478" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">best_move(): six-step optimizer, strict tie-breaking, and char **name</text>

  <!-- Panel 1: 6-step optimizer flow -->
  <rect x="28" y="60" width="904" height="236" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="84" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">1. How best_move(dst, cx, cy, tx, ty, &amp;name) selects the shortest valid move</text>

  <!-- Row 1 of steps: 1, 2, 3 -->
  <rect x="46" y="100" width="268" height="72" rx="8" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.2"/>
  <text x="62" y="122" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Step 1: Already there?</text>
  <text x="62" y="142" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">cx == tx &amp;&amp; cy == ty</text>
  <text x="62" y="160" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">return 0 bytes ("NONE")</text>

  <line x1="314" y1="136" x2="340" y2="136" stroke="#38BDF8" stroke-width="1.8" marker-end="url(#arrow-cyan)"/>

  <rect x="346" y="100" width="268" height="72" rx="8" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="362" y="122" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Step 2: Safe CUP fallback</text>
  <text x="362" y="142" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">best = cup(dst, tx, ty)</text>
  <text x="362" y="160" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">always valid baseline</text>

  <line x1="614" y1="136" x2="640" y2="136" stroke="#38BDF8" stroke-width="1.8" marker-end="url(#arrow-cyan)"/>

  <rect x="646" y="100" width="268" height="72" rx="8" fill="#1E2437" stroke="#B49CF5" stroke-width="1.2"/>
  <text x="662" y="122" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Step 3: Same-row guard</text>
  <text x="662" y="142" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">if (cx &lt; 0 || cy != ty)</text>
  <text x="662" y="160" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">return CUP immediately</text>

  <!-- Row 2 of steps: 4, 5, 6 -->
  <rect x="46" y="192" width="268" height="84" rx="8" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.2"/>
  <text x="62" y="214" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Step 4: Column 1 -&gt; CR</text>
  <text x="62" y="234" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">if (tx == 0) emit '\r'</text>
  <text x="62" y="252" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">1 byte (cannot be beaten)</text>
  <text x="62" y="268" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">return 1 ("CR")</text>

  <line x1="314" y1="234" x2="340" y2="234" stroke="#38BDF8" stroke-width="1.8" marker-end="url(#arrow-cyan)"/>

  <rect x="346" y="192" width="268" height="84" rx="8" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="362" y="214" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Step 5: Try CHA</text>
  <text x="362" y="234" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">n = cha(tmp, tx)</text>
  <text x="362" y="252" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">if (n &lt; best) replace dst</text>
  <text x="362" y="268" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">works left or right on row</text>

  <line x1="614" y1="234" x2="640" y2="234" stroke="#38BDF8" stroke-width="1.8" marker-end="url(#arrow-cyan)"/>

  <rect x="646" y="192" width="268" height="84" rx="8" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="662" y="214" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Step 6: Try CUF (if tx &gt; cx)</text>
  <text x="662" y="234" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">n = cuf(tmp, tx - cx)</text>
  <text x="662" y="252" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">if (n &lt; best) replace dst</text>
  <text x="662" y="268" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">strict '&lt;' keeps CHA on tie</text>

  <!-- Panel 2: char **name & Cost comparison -->
  <rect x="28" y="310" width="442" height="152" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="334" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">2a. Why const char **name (pointer to pointer)</text>

  <rect x="46" y="352" width="110" height="44" rx="6" fill="#1E2437" stroke="#B49CF5" stroke-width="1.2"/>
  <text x="101" y="371" text-anchor="middle" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">name</text>
  <text x="101" y="387" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">in best_move</text>

  <line x1="156" y1="374" x2="188" y2="374" stroke="#38BDF8" stroke-width="1.8" marker-end="url(#arrow-cyan)"/>

  <rect x="194" y="352" width="124" height="44" rx="6" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="256" y="371" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">*name</text>
  <text x="256" y="387" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">caller's ptr</text>

  <line x1="318" y1="374" x2="350" y2="374" stroke="#8BD5A8" stroke-width="1.8" marker-end="url(#arrow-green)"/>

  <rect x="356" y="352" width="96" height="44" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="404" y="378" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">"CUF"</text>

  <text x="46" y="422" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Returns byte length directly and reports</text>
  <text x="46" y="440" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">which command won via *name = "CUF"</text>

  <rect x="490" y="310" width="442" height="152" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="508" y="334" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">2b. Results &amp; future cost optimization</text>

  <rect x="508" y="350" width="406" height="40" rx="6" fill="#1E2437" stroke="#F2C47E" stroke-width="1"/>
  <text x="522" y="368" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Now:</text>
  <text x="562" y="368" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">build all candidates -&gt; measure -&gt; keep shortest</text>
  <text x="522" y="384" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">simple and clear for learning, builds unused buffers</text>

  <rect x="508" y="398" width="406" height="48" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.2"/>
  <text x="522" y="416" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Faster:</text>
  <text x="580" y="416" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">compute digit lengths -&gt; build winner once</text>
  <text x="522" y="435" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Across 8 test cases: 45% fewer bytes than full CUP</text>
</svg>
```

- [x] Step 2: Run `xmllint --noout public/images/notes/terminal/best-move-optimizer-flow.svg && rsvg-convert public/images/notes/terminal/best-move-optimizer-flow.svg -o /tmp/best-move-optimizer-flow.png`
- [x] Step 3: Read `/tmp/best-move-optimizer-flow.png` to verify alignment and zero overlaps, adjust if needed, and re-run Step 2.
- [x] Step 4: Commit `public/images/notes/terminal/best-move-optimizer-flow.svg`.

### Task 5: Create paint cache struct and character runs SVG → verify: `xmllint --noout public/images/notes/terminal/paint-cache-struct-and-runs.svg` and `rsvg-convert public/images/notes/terminal/paint-cache-struct-and-runs.svg -o /tmp/paint-cache-struct-and-runs.png` exit 0 and `/tmp/paint-cache-struct-and-runs.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/paint-cache-struct-and-runs.svg`

- [x] Step 1: Write `public/images/notes/terminal/paint-cache-struct-and-runs.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="450" viewBox="0 0 960 450" role="img" aria-label="Six character runs across rows 1 to 5 and the struct out paint cache combining buf[512], len, and cached cursor coordinates cx and cy">
  <rect x="1" y="1" width="958" height="448" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">paint cache: character runs on screen and struct out memory layout</text>

  <!-- Panel 1: 6 runs across Rows 1..5 -->
  <rect x="28" y="60" width="904" height="184" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="84" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">1. Representing a frame as 6 character runs {x, y, text}</text>

  <!-- Screen box -->
  <rect x="46" y="98" width="520" height="130" rx="8" fill="#0B0F19" stroke="#2A3150" stroke-width="1.2"/>
  <text x="64" y="122" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Row 1</text>
  <rect x="114" y="106" width="92" height="24" rx="4" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="160" y="122" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Title</text>
  <rect x="424" y="106" width="92" height="24" rx="4" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="470" y="122" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">12:00</text>

  <text x="64" y="150" fill="#2A3150" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Row 2</text>

  <text x="64" y="176" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Row 3</text>
  <rect x="114" y="160" width="32" height="24" rx="4" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.2"/>
  <text x="130" y="176" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">a</text>
  <rect x="190" y="160" width="32" height="24" rx="4" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.2"/>
  <text x="206" y="176" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">b</text>
  <rect x="266" y="160" width="32" height="24" rx="4" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.2"/>
  <text x="282" y="176" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">c</text>

  <text x="64" y="198" fill="#2A3150" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Row 4</text>

  <text x="64" y="218" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Row 5</text>
  <rect x="114" y="201" width="76" height="22" rx="4" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="152" y="216" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">done</text>

  <!-- Right coordinate legend -->
  <rect x="584" y="98" width="330" height="130" rx="8" fill="#1E2437" stroke="#2A3150" stroke-width="1"/>
  <text x="602" y="120" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Run coordinates (0-based)</text>
  <text x="602" y="142" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Run 1: { 0, 0, "Title" }</text>
  <text x="794" y="142" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">cx: 0 -&gt; 5</text>
  <text x="602" y="160" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Run 2: {20, 0, "12:00" }</text>
  <text x="794" y="160" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">cx: 20 -&gt; 25</text>
  <text x="602" y="178" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Runs 3..5: a(0,2) b(4,2) c(8,2)</text>
  <text x="602" y="196" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Run 6: { 0, 4, "done" }</text>
  <text x="794" y="196" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">cx: 0 -&gt; 4</text>
  <text x="602" y="216" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">Printable text total: 17 bytes</text>

  <!-- Panel 2: struct out layout -->
  <rect x="28" y="258" width="904" height="174" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="282" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">2. Extending struct out: output buffer + predicted cursor cache</text>

  <rect x="46" y="298" width="340" height="116" rx="8" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="64" y="322" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">buf[512] + len</text>
  <rect x="64" y="336" width="304" height="34" rx="5" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="216" y="357" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">ESC[2J | ESC[1;1H | Title | ESC[21G ...</text>
  <text x="64" y="394" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Holds queued bytes until one write()</text>

  <rect x="404" y="298" width="246" height="116" rx="8" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="422" y="322" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Cursor cache (cx, cy)</text>
  <text x="422" y="348" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Start: cx = -1, cy = -1</text>
  <text x="422" y="368" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">(-1 marks unknown position)</text>
  <text x="422" y="394" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Updated on move &amp; text</text>

  <rect x="668" y="298" width="246" height="116" rx="8" fill="#1E2437" stroke="#B49CF5" stroke-width="1.2"/>
  <text x="686" y="322" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">ASCII width rule</text>
  <text x="686" y="348" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">put_text() adds strlen(s)</text>
  <text x="686" y="368" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">cx += (int)n</text>
  <text x="686" y="394" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">UTF-8 needs display width later</text>
</svg>
```

- [x] Step 2: Run `xmllint --noout public/images/notes/terminal/paint-cache-struct-and-runs.svg && rsvg-convert public/images/notes/terminal/paint-cache-struct-and-runs.svg -o /tmp/paint-cache-struct-and-runs.png`
- [x] Step 3: Read `/tmp/paint-cache-struct-and-runs.png` to verify alignment and zero overlaps, adjust if needed, and re-run Step 2.
- [x] Step 4: Commit `public/images/notes/terminal/paint-cache-struct-and-runs.svg`.

### Task 6: Create render pipeline and dual buffers SVG → verify: `xmllint --noout public/images/notes/terminal/render-pipeline-and-dual-buffers.svg` and `rsvg-convert public/images/notes/terminal/render-pipeline-and-dual-buffers.svg -o /tmp/render-pipeline-and-dual-buffers.png` exit 0 and `/tmp/render-pipeline-and-dual-buffers.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/render-pipeline-and-dual-buffers.svg`

- [x] Step 1: Write `public/images/notes/terminal/render-pipeline-and-dual-buffers.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="460" viewBox="0 0 960 460" role="img" aria-label="Five-stage per-run rendering pipeline and dual-renderer benchmark comparing 64-byte CUP-only output against 58-byte best_move output">
  <defs>
    <marker id="arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8"/>
    </marker>
    <marker id="arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#8BD5A8"/>
    </marker>
  </defs>

  <rect x="1" y="1" width="958" height="458" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">paint_cache.c: per-run render loop and dual-buffer comparison (64b vs 58b)</text>

  <!-- Panel 1: 5-stage horizontal render loop -->
  <rect x="28" y="60" width="904" height="162" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="84" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">1. Per-run rendering pipeline (each run updates state for the next run)</text>

  <rect x="46" y="104" width="150" height="72" rx="8" fill="#1E2437" stroke="#B49CF5" stroke-width="1.2"/>
  <text x="121" y="130" text-anchor="middle" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">1. Next run</text>
  <text x="121" y="152" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">{x, y, text}</text>

  <line x1="196" y1="140" x2="218" y2="140" stroke="#38BDF8" stroke-width="1.8" marker-end="url(#arrow-cyan)"/>

  <rect x="224" y="104" width="150" height="72" rx="8" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="299" y="130" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">2. Read cache</text>
  <text x="299" y="152" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">o-&gt;cx, o-&gt;cy</text>

  <line x1="374" y1="140" x2="396" y2="140" stroke="#38BDF8" stroke-width="1.8" marker-end="url(#arrow-cyan)"/>

  <rect x="402" y="104" width="156" height="72" rx="8" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="480" y="130" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">3. best_move()</text>
  <text x="480" y="152" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">CUP/CHA/CUF/CR</text>

  <line x1="558" y1="140" x2="580" y2="140" stroke="#38BDF8" stroke-width="1.8" marker-end="url(#arrow-cyan)"/>

  <rect x="586" y="104" width="150" height="72" rx="8" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.2"/>
  <text x="661" y="130" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">4. Move &amp; set</text>
  <text x="661" y="152" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">cx=x, cy=y</text>

  <line x1="736" y1="140" x2="758" y2="140" stroke="#8BD5A8" stroke-width="1.8" marker-end="url(#arrow-green)"/>

  <rect x="764" y="104" width="150" height="72" rx="8" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="839" y="130" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">5. Write text</text>
  <text x="839" y="152" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">cx += strlen</text>

  <!-- Loopback arrow -->
  <path d="M 839 176 L 839 204 L 121 204 L 121 182" fill="none" stroke="#8C93BA" stroke-width="1.5" stroke-dasharray="5 3" marker-end="url(#arrow-cyan)"/>
  <rect x="404" y="193" width="152" height="20" rx="4" fill="#0F1422"/>
  <text x="480" y="207" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">loop over all 6 runs</text>

  <!-- Panel 2: Dual renderer comparison -->
  <rect x="28" y="236" width="904" height="206" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="260" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">2. Dual-renderer benchmark: compare both buffers, send only the smart one</text>

  <rect x="46" y="308" width="136" height="72" rx="8" fill="#1E2437" stroke="#B49CF5" stroke-width="1.2"/>
  <text x="114" y="336" text-anchor="middle" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">runs[6]</text>
  <text x="114" y="358" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">same picture</text>

  <path d="M 182 328 L 214 328 L 214 306 L 248 306" fill="none" stroke="#38BDF8" stroke-width="1.8" marker-end="url(#arrow-cyan)"/>
  <path d="M 182 360 L 214 360 L 214 382 L 248 382" fill="none" stroke="#8BD5A8" stroke-width="1.8" marker-end="url(#arrow-green)"/>

  <!-- Top branch: CUP only -->
  <rect x="256" y="278" width="392" height="56" rx="8" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="274" y="302" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">CUP-only renderer</text>
  <text x="568" y="302" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">64 bytes</text>
  <text x="274" y="322" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">4B clear + 17B text + 43B cursor moves</text>

  <!-- Bottom branch: Smart renderer -->
  <rect x="256" y="354" width="392" height="56" rx="8" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="274" y="378" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Smart renderer (best_move)</text>
  <text x="568" y="378" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">58 bytes</text>
  <text x="274" y="398" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">4B clear + 17B text + 37B moves (-14% moves)</text>

  <!-- Output to terminal -->
  <line x1="648" y1="382" x2="722" y2="382" stroke="#8BD5A8" stroke-width="2" marker-end="url(#arrow-green)"/>
  <text x="685" y="372" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">1 write()</text>

  <rect x="730" y="278" width="184" height="56" rx="8" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <text x="822" y="302" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">6 bytes saved</text>
  <text x="822" y="322" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">9.4% total / 14% moves</text>

  <rect x="730" y="354" width="184" height="56" rx="8" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="822" y="378" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Terminal</text>
  <text x="822" y="398" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">receives smart buffer</text>
</svg>
```

- [x] Step 2: Run `xmllint --noout public/images/notes/terminal/render-pipeline-and-dual-buffers.svg && rsvg-convert public/images/notes/terminal/render-pipeline-and-dual-buffers.svg -o /tmp/render-pipeline-and-dual-buffers.png`
- [x] Step 3: Read `/tmp/render-pipeline-and-dual-buffers.png` to verify alignment and zero overlaps, adjust if needed, and re-run Step 2.
- [x] Step 4: Commit `public/images/notes/terminal/render-pipeline-and-dual-buffers.svg`.

### Task 7: Create stale cache desync and buffering timeline SVG → verify: `xmllint --noout public/images/notes/terminal/stale-cache-desync-and-buffering.svg` and `rsvg-convert public/images/notes/terminal/stale-cache-desync-and-buffering.svg -o /tmp/stale-cache-desync-and-buffering.png` exit 0 and `/tmp/stale-cache-desync-and-buffering.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/stale-cache-desync-and-buffering.svg`

- [ ] Step 1: Write `public/images/notes/terminal/stale-cache-desync-and-buffering.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="460" viewBox="0 0 960 460" role="img" aria-label="Stale cursor cache at column 0 sending ESC[8C from actual column 5 to overshoot column 8 and land on column 13, plus renderer predicted state versus terminal execution on write">
  <defs>
    <marker id="arrow-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#F27A9B"/>
    </marker>
    <marker id="arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#8BD5A8"/>
    </marker>
    <marker id="arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8"/>
    </marker>
  </defs>

  <rect x="1" y="1" width="958" height="458" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">cache accuracy: what breaks on a stale cache vs safe buffered prediction</text>

  <!-- Panel 1: Stale cache desync -->
  <rect x="28" y="60" width="904" height="196" rx="10" fill="#0F1422" stroke="#F27A9B" stroke-width="1"/>
  <text x="46" y="84" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">1. Stale cache bug: forgot cx += 5 after "Title" (cached 0, actual 5)</text>

  <!-- 14 cells (0..13), step 60, x=58..898 -->
  <g font-family="JetBrains Mono, ui-monospace, monospace" font-size="10" fill="#8C93BA" text-anchor="middle">
    <text x="84" y="108">0</text><text x="144" y="108">1</text><text x="204" y="108">2</text><text x="264" y="108">3</text><text x="324" y="108">4</text>
    <text x="384" y="108" fill="#F2C47E" font-weight="700">5</text>
    <text x="444" y="108">6</text><text x="504" y="108">7</text>
    <text x="564" y="108" fill="#8BD5A8" font-weight="700">8</text>
    <text x="624" y="108">9</text><text x="684" y="108">10</text><text x="744" y="108">11</text><text x="804" y="108">12</text>
    <text x="864" y="108" fill="#F27A9B" font-weight="700">13</text>
  </g>

  <!-- T i t l e -->
  <rect x="58" y="114" width="52" height="30" rx="4" fill="#1E2437" stroke="#38BDF8" stroke-width="1"/>
  <text x="84" y="134" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">T</text>
  <rect x="118" y="114" width="52" height="30" rx="4" fill="#1E2437" stroke="#38BDF8" stroke-width="1"/>
  <text x="144" y="134" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">i</text>
  <rect x="178" y="114" width="52" height="30" rx="4" fill="#1E2437" stroke="#38BDF8" stroke-width="1"/>
  <text x="204" y="134" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">t</text>
  <rect x="238" y="114" width="52" height="30" rx="4" fill="#1E2437" stroke="#38BDF8" stroke-width="1"/>
  <text x="264" y="134" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">l</text>
  <rect x="298" y="114" width="52" height="30" rx="4" fill="#1E2437" stroke="#38BDF8" stroke-width="1"/>
  <text x="324" y="134" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">e</text>

  <!-- Col 5 actual cursor -->
  <rect x="358" y="114" width="52" height="30" rx="4" fill="#1E2437" stroke="#F2C47E" stroke-width="1.8"/>
  <rect x="378" y="122" width="12" height="14" rx="1" fill="#F2C47E"/>

  <!-- Col 6, 7 -->
  <rect x="418" y="114" width="52" height="30" rx="4" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <rect x="478" y="114" width="52" height="30" rx="4" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>

  <!-- Col 8 expected -->
  <rect x="538" y="114" width="52" height="30" rx="4" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5" stroke-dasharray="4 3"/>
  <text x="564" y="133" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">goal</text>

  <!-- Col 9..12 -->
  <rect x="598" y="114" width="52" height="30" rx="4" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <rect x="658" y="114" width="52" height="30" rx="4" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <rect x="718" y="114" width="52" height="30" rx="4" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <rect x="778" y="114" width="52" height="30" rx="4" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>

  <!-- Col 13 wrong -->
  <rect x="838" y="114" width="52" height="30" rx="4" fill="#1E2437" stroke="#F27A9B" stroke-width="1.8"/>
  <text x="864" y="134" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">!</text>

  <!-- Red overshoot arrow from col 5 to col 13 -->
  <path d="M 384 148 L 384 176 L 864 176 L 864 150" fill="none" stroke="#F27A9B" stroke-width="2" marker-end="url(#arrow-red)"/>
  <rect x="536" y="164" width="184" height="22" rx="4" fill="#0F1422"/>
  <text x="628" y="179" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">ESC[8C from 5 -&gt; col 13</text>

  <!-- Labels -->
  <text x="58" y="210" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Stale cache (0) wanted col 8, so it computed distance 8 - 0 = 8.</text>
  <text x="58" y="230" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Actual cursor: col 5</text>
  <text x="270" y="230" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Expected: col 8</text>
  <text x="456" y="230" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Actual landing: 5 + 8 = col 13 (corrupted frame)</text>

  <!-- Panel 2: Buffered prediction timeline -->
  <rect x="28" y="270" width="904" height="172" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="294" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">2. Why predicting state while buffering is still exact</text>

  <!-- Track A: Renderer -->
  <text x="46" y="332" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Renderer (RAM)</text>
  <rect x="184" y="310" width="178" height="36" rx="6" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="273" y="332" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Queue CUP -&gt; (0,0)</text>
  <line x1="362" y1="328" x2="394" y2="328" stroke="#38BDF8" stroke-width="1.8" marker-end="url(#arrow-cyan)"/>

  <rect x="400" y="310" width="194" height="36" rx="6" fill="#1E2437" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="497" y="332" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Queue "Title" -&gt; (5,0)</text>
  <line x1="594" y1="328" x2="626" y2="328" stroke="#8BD5A8" stroke-width="1.8" marker-end="url(#arrow-green)"/>

  <rect x="632" y="310" width="282" height="36" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="773" y="332" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">write() flushes whole buffer once</text>

  <!-- Track B: Terminal -->
  <text x="46" y="388" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Terminal</text>
  <rect x="184" y="366" width="410" height="36" rx="6" fill="#0B0F19" stroke="#2A3150" stroke-width="1" stroke-dasharray="5 3"/>
  <text x="389" y="388" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Unchanged while renderer builds buffer in memory</text>
  <line x1="594" y1="384" x2="626" y2="384" stroke="#8BD5A8" stroke-width="1.8" marker-end="url(#arrow-green)"/>

  <rect x="632" y="366" width="282" height="36" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.2"/>
  <text x="773" y="388" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Replays CUP + "Title" -&gt; reaches (5,0)</text>

  <text x="46" y="426" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Predicted state matches terminal state because bytes are processed strictly in order.</text>
</svg>
```

- [ ] Step 2: Run `xmllint --noout public/images/notes/terminal/stale-cache-desync-and-buffering.svg && rsvg-convert public/images/notes/terminal/stale-cache-desync-and-buffering.svg -o /tmp/stale-cache-desync-and-buffering.png`
- [ ] Step 3: Read `/tmp/stale-cache-desync-and-buffering.png` to verify alignment and zero overlaps, adjust if needed, and re-run Step 2.
- [ ] Step 4: Commit `public/images/notes/terminal/stale-cache-desync-and-buffering.svg`.

### Task 8: Create merged runs and gap-merging SVG → verify: `xmllint --noout public/images/notes/terminal/merged-runs-space-padding.svg` and `rsvg-convert public/images/notes/terminal/merged-runs-space-padding.svg -o /tmp/merged-runs-space-padding.png` exit 0 and `/tmp/merged-runs-space-padding.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/merged-runs-space-padding.svg`

- [ ] Step 1: Write `public/images/notes/terminal/merged-runs-space-padding.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="360" viewBox="0 0 960 360" role="img" aria-label="Comparing separate runs on row 3 using ESC[5G and ESC[9G (17 bytes) against gap merging with spaces (15 bytes), lowering the complete frame from 58 bytes to 56 bytes">
  <rect x="1" y="1" width="958" height="358" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">gap merging: writing 3 spaces (3b) beats sending esc[5g (4b)</text>

  <!-- Panel 1: Separate runs (17B) -->
  <rect x="28" y="60" width="904" height="114" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="84" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">1. Separate runs on Row 3: 3 runs + 2 CHA moves = 17 bytes</text>

  <rect x="46" y="100" width="132" height="54" rx="6" fill="#1E2437" stroke="#2A3150" stroke-width="1"/>
  <text x="112" y="122" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">ESC[3;1H</text>
  <text x="112" y="142" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">6B</text>

  <rect x="186" y="100" width="60" height="54" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.2"/>
  <text x="216" y="122" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">a</text>
  <text x="216" y="142" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">1B</text>

  <rect x="254" y="100" width="128" height="54" rx="6" fill="#1E2437" stroke="#F27A9B" stroke-width="1.2"/>
  <text x="318" y="122" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">ESC[5G</text>
  <text x="318" y="142" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">4B move</text>

  <rect x="390" y="100" width="60" height="54" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.2"/>
  <text x="420" y="122" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">b</text>
  <text x="420" y="142" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">1B</text>

  <rect x="458" y="100" width="128" height="54" rx="6" fill="#1E2437" stroke="#F27A9B" stroke-width="1.2"/>
  <text x="522" y="122" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">ESC[9G</text>
  <text x="522" y="142" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">4B move</text>

  <rect x="594" y="100" width="60" height="54" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.2"/>
  <text x="624" y="122" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">c</text>
  <text x="624" y="142" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">1B</text>

  <rect x="678" y="100" width="236" height="54" rx="6" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="796" y="122" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">Row 3 total: 17 bytes</text>
  <text x="796" y="142" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Frame total: 58 bytes</text>

  <!-- Panel 2: Merged run (15B) -->
  <rect x="28" y="188" width="904" height="154" rx="10" fill="#0F1422" stroke="#8BD5A8" stroke-width="1.2"/>
  <text x="46" y="212" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">2. Merged run (gap merging): rewrite 3-cell gaps with spaces = 15 bytes</text>

  <rect x="46" y="228" width="132" height="54" rx="6" fill="#1E2437" stroke="#2A3150" stroke-width="1"/>
  <text x="112" y="250" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">ESC[3;1H</text>
  <text x="112" y="270" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">6B</text>

  <rect x="186" y="228" width="468" height="54" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="420" y="251" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">"a" + 3 spaces + "b" + 3 spaces + "c"</text>
  <text x="420" y="271" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">9 bytes total (1 + 3 + 1 + 3 + 1), zero horizontal moves</text>

  <rect x="678" y="228" width="236" height="54" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="796" y="250" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">Row 3 total: 15 bytes</text>
  <text x="796" y="270" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Frame: 58B -&gt; 56B (-2B)</text>

  <text x="46" y="314" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Safe only when gap contents and styling are known (such as empty spaces after ESC[2J).</text>
</svg>
```

- [ ] Step 2: Run `xmllint --noout public/images/notes/terminal/merged-runs-space-padding.svg && rsvg-convert public/images/notes/terminal/merged-runs-space-padding.svg -o /tmp/merged-runs-space-padding.png`
- [ ] Step 3: Read `/tmp/merged-runs-space-padding.png` to verify alignment and zero overlaps, adjust if needed, and re-run Step 2.
- [ ] Step 4: Commit `public/images/notes/terminal/merged-runs-space-padding.svg`.

### Task 9: Replace ASCII diagrams with the 8 SVGs in 04-escape-sequence-part-3.md and verify build, tests, and size budget → verify: `ASTRO_TELEMETRY_DISABLED=1 npm run build && npm test && npm run size` exits 0 and `node` check confirms all 8 SVGs referenced in `src/content/notes/terminal/04-escape-sequence-part-3.md` exist under `public/` with matching dimensions

**Blocked by:** Task 1, Task 2, Task 3, Task 4, Task 5, Task 6, Task 7, Task 8

**Files:**
- Modify: `src/content/notes/terminal/04-escape-sequence-part-3.md:54-73`
- Modify: `src/content/notes/terminal/04-escape-sequence-part-3.md:360-384`
- Modify: `src/content/notes/terminal/04-escape-sequence-part-3.md:439-472`
- Modify: `src/content/notes/terminal/04-escape-sequence-part-3.md:750-766`
- Modify: `src/content/notes/terminal/04-escape-sequence-part-3.md:1077-1097`
- Modify: `src/content/notes/terminal/04-escape-sequence-part-3.md:1485-1563`
- Modify: `src/content/notes/terminal/04-escape-sequence-part-3.md:2693-2715`
- Modify: `src/content/notes/terminal/04-escape-sequence-part-3.md:2815-2834`
- Modify: `src/content/notes/terminal/04-escape-sequence-part-3.md:3057-3093`
- Modify: `src/content/notes/terminal/04-escape-sequence-part-3.md:3447-3470`
- Modify: `src/content/notes/terminal/04-escape-sequence-part-3.md:3955-3967`
- Modify: `src/content/notes/terminal/04-escape-sequence-part-3.md:3999-4033`
- Modify: `src/content/notes/terminal/04-escape-sequence-part-3.md:4106-4119`

- [ ] Step 1: Update `src/content/notes/terminal/04-escape-sequence-part-3.md` by replacing the major ASCII diagram blocks cleanly with the 8 lazy `<img>` tags:
  1. Replace lines 56-71 (`Absolute movement ... Relative movement ...` ASCII block) with:
     `<img width="960" height="440" alt="Row 5 cursor at column 10 moving to column 13, comparing 7-byte CUP ESC[5;13H, 5-byte CHA ESC[13G, and 4-byte CUF ESC[3C." src="/images/notes/terminal/cup-cha-cuf-comparison.svg" loading="lazy" decoding="async" />`
  2. Replace lines 362-382 (`Renderer / Cursor cache / Terminal` ASCII box) with:
     `<img width="960" height="470" alt="Renderer cursor cache updating from x=9 y=4 to x=12 y=4 after emitting ESC[3C, plus the decision tree selecting allowed cursor movement commands." src="/images/notes/terminal/cursor-cache-and-decision-tree.svg" loading="lazy" decoding="async" />`
     And replace the redundant ASCII tree at lines 441-470 (`Is the cursor position known? ...`) with a concise 4-line bullet summary pointing to the decision tree above (preserving every rule: unknown or different row uses CUP, same cell skips movement, target left uses CR/CHA/CUP, target right compares CUF/CHA/CUP).
  3. Replace lines 1079-1095 (`Target position -> CUP/CHA/CUF -> Buffer A/B/C -> Compare lengths` ASCII tree) with:
     `<img width="960" height="440" alt="Byte structures of CUP ESC[40;13H (8 bytes), CHA ESC[13G (5 bytes), and CUF ESC[3C (4 bytes) and running all three builders into Buffers A, B, and C to compare lengths." src="/images/notes/terminal/three-builders-comparison.svg" loading="lazy" decoding="async" />`
     And simplify lines 752-764 (`CUP / CHA / CUF` ASCII brackets) into three clean single-line summaries (`CUP: ESC[40;13H (8 bytes)`, `CHA: ESC[13G (5 bytes)`, `CUF: ESC[3C (4 bytes)`).
  4. Replace lines 1487-1508 (`Current position / best_move() / CUP CHA CUF CR` ASCII diagram) with:
     `<img width="960" height="480" alt="Six-step best_move() optimizer flow from 0-byte no-op through CUP fallback, CR, CHA, and CUF with strict less-than tie-breaking, pointer-to-pointer output, and 45% savings." src="/images/notes/terminal/best-move-optimizer-flow.svg" loading="lazy" decoding="async" />`
     And replace the redundant long ASCII decision tree at lines 1525-1561 (`Is the cursor position known? ...`) with a clean numbered rule list (1. unknown or different row -> CUP, 2. already at target -> 0 bytes, 3. same row col 1 -> CR 1 byte, 4. same row left -> compare CUP and CHA, 5. same row right -> compare CUP, CHA, and CUF).
  5. Replace lines 2695-2713 (`Column: 1234567890... Run 1 ... Run 6` ASCII box) with a concise 3-line bullet summary of the six runs (`Row 1: Run 1 "Title" at col 0, Run 2 "12:00" at col 20`, `Row 3: Run 3 "a" at col 0, Run 4 "b" at col 4, Run 5 "c" at col 8`, `Row 5: Run 6 "done" at col 0`), and replace lines 2817-2832 (`Output State / buf[512] / len / cx cy` ASCII box) with:
     `<img width="960" height="450" alt="Six character runs laid out across rows 1 to 5 and the struct out paint cache combining buf[512], len, and predicted cursor coordinates cx and cy." src="/images/notes/terminal/paint-cache-struct-and-runs.svg" loading="lazy" decoding="async" />`
  6. Replace lines 3059-3091 (`Next run -> Read cached cursor state -> ...` ASCII boxes) with:
     `<img width="960" height="460" alt="Five-stage per-run rendering pipeline and dual-renderer benchmark comparing 64-byte CUP-only output against 58-byte best_move output." src="/images/notes/terminal/render-pipeline-and-dual-buffers.svg" loading="lazy" decoding="async" />`
     And replace lines 3449-3468 (`Array of runs -> CUP renderer / Smart renderer -> Terminal` ASCII tree) with a concise 2-line summary pointing to the dual-renderer pipeline diagram above (`CUP renderer -> 64 bytes` vs `Smart renderer -> 58 bytes -> single write() to terminal`).
  7. Replace lines 3957-3965 (`Zero-based column ... Actual / Expected / Wrong destination` ASCII diagram) with:
     `<img width="960" height="460" alt="Stale cursor cache at column 0 sending ESC[8C from actual column 5 to overshoot column 8 and land on column 13, plus renderer predicted state versus terminal replay on write()." src="/images/notes/terminal/stale-cache-desync-and-buffering.svg" loading="lazy" decoding="async" />`
     And simplify lines 4001-4031 (`Renderer's predicted state ... Actual terminal state ...` vertical ASCII flow) into two clean 1-line sequences (`Renderer (RAM): queue CUP -> predict (0,0) -> queue "Title" -> predict (5,0)` and `Terminal: unchanged while buffering -> write() -> process CUP -> process "Title" -> reach (5,0)`).
  8. Replace lines 4108-4117 (`Separate runs ... Merged run ...` ASCII block) with:
     `<img width="960" height="360" alt="Comparing separate runs on row 3 using ESC[5G and ESC[9G (17 bytes) against gap merging with spaces (15 bytes), lowering the full frame from 58 bytes to 56 bytes." src="/images/notes/terminal/merged-runs-space-padding.svg" loading="lazy" decoding="async" />`

- [ ] Step 2: Run `node -e 'import("node:fs").then(fs => { const md = fs.readFileSync("src/content/notes/terminal/04-escape-sequence-part-3.md", "utf8"); const imgs = [...md.matchAll(/<img width="(\d+)" height="(\d+)" alt="([^"]+)" src="(\/images\/notes\/terminal\/[^"]+\.svg)"/g)]; if (imgs.length !== 8) process.exit(1); for (const [, w, h, alt, src] of imgs) { const svg = fs.readFileSync("public" + src, "utf8"); if (!svg.includes(`width="${w}"`) || !svg.includes(`height="${h}"`)) process.exit(1); } })'`
- [ ] Step 3: Run `ASTRO_TELEMETRY_DISABLED=1 npm run build && npm test && npm run size`
- [ ] Step 4: Commit `src/content/notes/terminal/04-escape-sequence-part-3.md`.
