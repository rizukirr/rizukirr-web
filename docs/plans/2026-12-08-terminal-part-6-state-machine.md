# terminal-part-6-state-machine: Implementation Plan

**Spec:** docs/specs/2026-12-08-terminal-part-6-state-machine-design.md
**Goal:** Convert the author's learning note on modeling the terminal as a state machine and building a 60-line C mini-emulator into `src/content/notes/terminal/06-terminal-as-state-machine.md` with a frontmatter description and three low-text visual flow SVG diagrams.
**Architecture:** Three independent 960px-wide flow SVGs live under `public/images/notes/terminal/` using the terminal chrome, `JetBrains Mono` typography, and `src/styles/tokens.css` colors. `src/content/notes/terminal/06-terminal-as-state-machine.md` embeds all three SVGs via lazy `<img>` tags, explains every concept without internal `libterm` symbol names, includes the verified `c2_s1_ex1.c` listing, and ends with `## Further reading`.

## Global constraints

- Zero new runtime or dev dependencies.
- Reuse the `src/styles/tokens.css` dark palette and arrow-driven, low-text flow style established in Part 5.
- Never mention internal `libterm` symbol names (`lt__`, `lt_present`, `output.c`) in prose, code comments, or diagrams (frontmatter `tag` stays `["terminal", "libterm", "c"]`).
- Keep `## Further reading` as the final H2 section of the article.
- Keep prose compliant with plain typography (no em dashes, en dashes, spaced dashes, or prose semicolons, straight quotes only, sentence case headings, no bold label lists).
- Run limits: at most 3 verify rounds, at most $0 on paid runs.

### Task 1: Create state-machine input transition hub SVG → verify: `xmllint --noout public/images/notes/terminal/state-machine-input-transitions.svg` and `rsvg-convert public/images/notes/terminal/state-machine-input-transitions.svg -o /tmp/verify-c2-state-machine-input-transitions.png` exit 0 and `/tmp/verify-c2-state-machine-input-transitions.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/state-machine-input-transitions.svg`

- [ ] Step 1: Write `public/images/notes/terminal/state-machine-input-transitions.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="430" viewBox="0 0 960 430" role="img" aria-label="State machine flow showing how cursor moves update only x and y, SGR updates only fg and bg, and printable bytes both draw using fg and bg and advance x by 1, mirrored by a renderer cache">
  <defs>
    <marker id="arr-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8"/>
    </marker>
    <marker id="arr-yellow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#F2C47E"/>
    </marker>
    <marker id="arr-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#8BD5A8"/>
    </marker>
    <marker id="arr-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#8C93BA"/>
    </marker>
  </defs>

  <rect x="1" y="1" width="958" height="428" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">terminal as a state machine: which bytes change which state</text>

  <!-- Main canvas -->
  <rect x="28" y="58" width="904" height="278" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>

  <!-- Left input group 1: Cursor moves -->
  <rect x="48" y="78" width="246" height="84" rx="8" fill="#141A2B" stroke="#38BDF8" stroke-width="1.4"/>
  <text x="64" y="100" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Cursor moves</text>
  <text x="64" y="122" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">\r -> x = 0     CUP -> (c-1, r-1)</text>
  <text x="64" y="144" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">CHA -> c - 1    CUF -> x + n</text>

  <!-- Left input group 2: Printable byte -->
  <rect x="48" y="176" width="246" height="62" rx="8" fill="#141A2B" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="64" y="200" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Printable byte ('H', '!')</text>
  <text x="64" y="222" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">draws at (x, y) + advances x + 1</text>

  <!-- Left input group 3: SGR -->
  <rect x="48" y="252" width="246" height="62" rx="8" fill="#141A2B" stroke="#F2C47E" stroke-width="1.4"/>
  <text x="64" y="276" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">SGR (ESC[...m)</text>
  <text x="64" y="298" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">changes fg / bg (draws nothing)</text>

  <!-- Center-right State Machine Box -->
  <rect x="436" y="84" width="244" height="224" rx="12" fill="#141A2B" stroke="#B49CF5" stroke-width="1.6"/>
  <text x="558" y="110" text-anchor="middle" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">TERMINAL STATE</text>

  <!-- Position registers -->
  <rect x="458" y="124" width="200" height="72" rx="8" fill="#1E2437" stroke="#38BDF8" stroke-width="1.3"/>
  <text x="558" y="146" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Cursor position</text>
  <rect x="478" y="156" width="70" height="28" rx="5" fill="#0B0F19" stroke="#38BDF8" stroke-width="1"/>
  <text x="513" y="175" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">x</text>
  <rect x="568" y="156" width="70" height="28" rx="5" fill="#0B0F19" stroke="#38BDF8" stroke-width="1"/>
  <text x="603" y="175" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">y</text>

  <!-- Color registers -->
  <rect x="458" y="214" width="200" height="72" rx="8" fill="#1E2437" stroke="#F2C47E" stroke-width="1.3"/>
  <text x="558" y="236" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Active colors</text>
  <rect x="478" y="246" width="70" height="28" rx="5" fill="#0B0F19" stroke="#F2C47E" stroke-width="1"/>
  <text x="513" y="265" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">fg</text>
  <rect x="568" y="246" width="70" height="28" rx="5" fill="#0B0F19" stroke="#F2C47E" stroke-width="1"/>
  <text x="603" y="265" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">bg</text>

  <!-- Arrows from inputs into state registers -->
  <path d="M 294 120 L 382 120 L 382 146 L 448 146" fill="none" stroke="#38BDF8" stroke-width="2" marker-end="url(#arr-cyan)"/>
  <text x="364" y="112" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">x, y only</text>

  <path d="M 294 207 L 372 207 L 372 174 L 448 174" fill="none" stroke="#8BD5A8" stroke-width="2" marker-end="url(#arr-green)"/>
  <text x="364" y="199" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">x + 1</text>

  <path d="M 294 283 L 382 283 L 382 256 L 448 256" fill="none" stroke="#F2C47E" stroke-width="2" marker-end="url(#arr-yellow)"/>
  <text x="364" y="275" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">fg, bg only</text>

  <!-- Right Screen Output Box -->
  <path d="M 658 164 L 722 164 L 722 196 L 748 196" fill="none" stroke="#8BD5A8" stroke-width="1.8" marker-end="url(#arr-green)"/>
  <path d="M 658 250 L 722 250 L 722 216 L 748 216" fill="none" stroke="#8BD5A8" stroke-width="1.8" marker-end="url(#arr-green)"/>
  <text x="716" y="154" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">reads</text>

  <rect x="756" y="146" width="156" height="118" rx="10" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="834" y="174" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">SCREEN CELL</text>
  <rect x="794" y="186" width="80" height="44" rx="6" fill="#0B0F19" stroke="#F27A9B" stroke-width="1.4"/>
  <text x="834" y="216" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="20" font-weight="700">H</text>
  <text x="834" y="250" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">at (x, y) in fg/bg</text>

  <!-- Bottom Mirror Cache Strip -->
  <rect x="28" y="350" width="904" height="62" rx="10" fill="#141A2B" stroke="#B49CF5" stroke-width="1.2"/>
  <text x="52" y="386" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Renderer cache</text>
  <rect x="196" y="366" width="218" height="30" rx="6" fill="#1E2437" stroke="#38BDF8" stroke-width="1.1"/>
  <text x="305" y="386" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">cur_x, cur_y, cur_fg, cur_bg</text>
  <line x1="422" y1="381" x2="486" y2="381" stroke="#8C93BA" stroke-width="1.6" stroke-dasharray="4 3" marker-end="url(#arr-muted)"/>
  <text x="454" y="372" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="9">mirrors</text>
  <rect x="494" y="366" width="166" height="30" rx="6" fill="#1E2437" stroke="#B49CF5" stroke-width="1.1"/>
  <text x="577" y="386" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">terminal (x, y, fg, bg)</text>
  <line x1="668" y1="381" x2="706" y2="381" stroke="#8BD5A8" stroke-width="1.6" marker-end="url(#arr-green)"/>
  <rect x="714" y="366" width="198" height="30" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.2"/>
  <text x="813" y="386" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">skips redundant bytes</text>
</svg>
```

- [ ] Step 2: Run `xmllint --noout public/images/notes/terminal/state-machine-input-transitions.svg`
- [ ] Step 3: Run `rsvg-convert public/images/notes/terminal/state-machine-input-transitions.svg -o /tmp/verify-c2-state-machine-input-transitions.png` and inspect via `read_file`
- [ ] Step 4: Commit `public/images/notes/terminal/state-machine-input-transitions.svg`

### Task 2: Create step-by-step state register trace SVG → verify: `xmllint --noout public/images/notes/terminal/state-machine-stream-trace.svg` and `rsvg-convert public/images/notes/terminal/state-machine-stream-trace.svg -o /tmp/verify-c2-state-machine-stream-trace.png` exit 0 and `/tmp/verify-c2-state-machine-stream-trace.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/state-machine-stream-trace.svg`

- [ ] Step 1: Write `public/images/notes/terminal/state-machine-stream-trace.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="460" viewBox="0 0 960 460" role="img" aria-label="Step-by-step state evolution across ESC[2;3H, ESC[31m, H, i, ESC[5G, ESC[0m, and ! showing x, y, fg, bg registers, the skippable ESC[5G no-op, the full ESC[0m reset, and the resulting row 1 cells">
  <defs>
    <marker id="arr-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#8C93BA"/>
    </marker>
    <marker id="arr-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#8BD5A8"/>
    </marker>
  </defs>

  <rect x="1" y="1" width="958" height="458" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">state register trace: ESC[2;3H ESC[31m Hi ESC[5G ESC[0m !</text>

  <!-- Main Timeline Panel -->
  <rect x="28" y="58" width="904" height="278" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>

  <!-- Highlight columns for ESC[5G no-op and ESC[0m full reset -->
  <rect x="612" y="70" width="96" height="254" rx="8" fill="#141A2B" stroke="#38BDF8" stroke-width="1.2" stroke-dasharray="4 3"/>
  <text x="660" y="88" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="9" font-weight="700">no-op (x=4)</text>

  <rect x="716" y="70" width="96" height="254" rx="8" fill="#141A2B" stroke="#F2C47E" stroke-width="1.2" stroke-dasharray="4 3"/>
  <text x="764" y="88" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="9" font-weight="700">resets fg+bg</text>

  <!-- Lane labels -->
  <text x="46" y="122" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">INPUT</text>
  <text x="46" y="176" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">x, y</text>
  <text x="46" y="232" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">fg</text>
  <text x="46" y="288" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">bg</text>

  <!-- 8 columns: start, ESC[2;3H, ESC[31m, H, i, ESC[5G, ESC[0m, ! -->
  <!-- centers: 140, 244, 348, 452, 556, 660, 764, 868 (step 104) -->
  <!-- Row 1: Input tokens -->
  <rect x="104" y="100" width="72" height="34" rx="6" fill="#141A2B" stroke="#2A3150" stroke-width="1"/>
  <text x="140" y="121" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">start</text>
  <line x1="178" y1="117" x2="194" y2="117" stroke="#8C93BA" stroke-width="1.4" marker-end="url(#arr-muted)"/>

  <rect x="200" y="100" width="88" height="34" rx="6" fill="#1E2437" stroke="#38BDF8" stroke-width="1.3"/>
  <text x="244" y="121" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">ESC[2;3H</text>
  <line x1="290" y1="117" x2="300" y2="117" stroke="#8C93BA" stroke-width="1.4" marker-end="url(#arr-muted)"/>

  <rect x="306" y="100" width="84" height="34" rx="6" fill="#1E2437" stroke="#F27A9B" stroke-width="1.3"/>
  <text x="348" y="121" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">ESC[31m</text>
  <line x1="392" y1="117" x2="412" y2="117" stroke="#8C93BA" stroke-width="1.4" marker-end="url(#arr-muted)"/>

  <rect x="418" y="100" width="68" height="34" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.3"/>
  <text x="452" y="121" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">H</text>
  <line x1="488" y1="117" x2="516" y2="117" stroke="#8C93BA" stroke-width="1.4" marker-end="url(#arr-muted)"/>

  <rect x="522" y="100" width="68" height="34" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.3"/>
  <text x="556" y="121" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">i</text>
  <line x1="592" y1="117" x2="614" y2="117" stroke="#8C93BA" stroke-width="1.4" marker-end="url(#arr-muted)"/>

  <rect x="620" y="100" width="80" height="34" rx="6" fill="#1E2437" stroke="#38BDF8" stroke-width="1.3"/>
  <text x="660" y="121" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">ESC[5G</text>
  <line x1="702" y1="117" x2="718" y2="117" stroke="#8C93BA" stroke-width="1.4" marker-end="url(#arr-muted)"/>

  <rect x="724" y="100" width="80" height="34" rx="6" fill="#1E2437" stroke="#F2C47E" stroke-width="1.3"/>
  <text x="764" y="121" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">ESC[0m</text>
  <line x1="806" y1="117" x2="828" y2="117" stroke="#8C93BA" stroke-width="1.4" marker-end="url(#arr-muted)"/>

  <rect x="834" y="100" width="68" height="34" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.3"/>
  <text x="868" y="121" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">!</text>

  <!-- Row 2: x, y values (0-based) -->
  <text x="140" y="176" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">?, ?</text>
  <rect x="208" y="156" width="72" height="30" rx="6" fill="#38BDF8" fill-opacity="0.18" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="244" y="176" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">2, 1</text>
  <text x="348" y="176" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">2, 1</text>
  <rect x="416" y="156" width="72" height="30" rx="6" fill="#8BD5A8" fill-opacity="0.16" stroke="#8BD5A8" stroke-width="1.1"/>
  <text x="452" y="176" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">3, 1</text>
  <rect x="520" y="156" width="72" height="30" rx="6" fill="#8BD5A8" fill-opacity="0.16" stroke="#8BD5A8" stroke-width="1.1"/>
  <text x="556" y="176" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">4, 1</text>
  <text x="660" y="176" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">4, 1</text>
  <text x="764" y="176" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">4, 1</text>
  <rect x="832" y="156" width="72" height="30" rx="6" fill="#8BD5A8" fill-opacity="0.16" stroke="#8BD5A8" stroke-width="1.1"/>
  <text x="868" y="176" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">5, 1</text>

  <!-- Row 3: fg values -->
  <text x="140" y="232" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">?</text>
  <text x="244" y="232" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">?</text>
  <rect x="308" y="212" width="392" height="30" rx="15" fill="#F27A9B" fill-opacity="0.16" stroke="#F27A9B" stroke-width="1.2"/>
  <text x="348" y="232" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">red</text>
  <text x="452" y="232" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">red</text>
  <text x="556" y="232" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">red</text>
  <text x="660" y="232" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">red</text>
  <rect x="724" y="212" width="180" height="30" rx="15" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="764" y="232" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">def</text>
  <text x="868" y="232" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">def</text>

  <!-- Row 4: bg values -->
  <text x="140" y="288" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">?</text>
  <text x="244" y="288" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">?</text>
  <text x="348" y="288" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">?</text>
  <text x="452" y="288" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">?</text>
  <text x="556" y="288" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">?</text>
  <text x="660" y="288" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">?</text>
  <rect x="724" y="268" width="180" height="30" rx="15" fill="#1E2437" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="764" y="288" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">def</text>
  <text x="868" y="288" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">def</text>

  <!-- Panel 2: Resulting Row 1 Grid -->
  <rect x="28" y="350" width="904" height="92" rx="10" fill="#141A2B" stroke="#2A3150" stroke-width="1"/>
  <text x="48" y="401" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Row y = 1</text>

  <!-- 6 cells x = 0..5 -->
  <g font-family="JetBrains Mono, ui-monospace, monospace" font-size="10" fill="#8C93BA" text-anchor="middle">
    <text x="186" y="370">x=0</text><text x="274" y="370">x=1</text>
    <text x="362" y="370" fill="#F27A9B">x=2</text><text x="450" y="370" fill="#F27A9B">x=3</text>
    <text x="538" y="370" fill="#F1F5FF">x=4</text><text x="626" y="370" fill="#38BDF8">x=5</text>
  </g>
  <rect x="148" y="378" width="76" height="44" rx="6" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>
  <rect x="236" y="378" width="76" height="44" rx="6" fill="#0B0F19" stroke="#2A3150" stroke-width="1"/>

  <rect x="324" y="378" width="76" height="44" rx="6" fill="#1E2437" stroke="#F27A9B" stroke-width="1.5"/>
  <text x="362" y="407" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="18" font-weight="700">H</text>

  <rect x="412" y="378" width="76" height="44" rx="6" fill="#1E2437" stroke="#F27A9B" stroke-width="1.5"/>
  <text x="450" y="407" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="18" font-weight="700">i</text>

  <rect x="500" y="378" width="76" height="44" rx="6" fill="#1E2437" stroke="#8C93BA" stroke-width="1.3"/>
  <text x="538" y="407" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="18" font-weight="700">!</text>

  <rect x="588" y="378" width="76" height="44" rx="6" fill="#0B0F19" stroke="#38BDF8" stroke-width="1.4" stroke-dasharray="4 3"/>
  <rect x="620" y="392" width="12" height="16" rx="1" fill="#38BDF8"/>

  <!-- End state pill -->
  <rect x="692" y="378" width="222" height="44" rx="8" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.3"/>
  <text x="803" y="398" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">End state</text>
  <text x="803" y="414" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">(5, 1)  fg=def  bg=def</text>
</svg>
```

- [ ] Step 2: Run `xmllint --noout public/images/notes/terminal/state-machine-stream-trace.svg`
- [ ] Step 3: Run `rsvg-convert public/images/notes/terminal/state-machine-stream-trace.svg -o /tmp/verify-c2-state-machine-stream-trace.png` and inspect via `read_file`
- [ ] Step 4: Commit `public/images/notes/terminal/state-machine-stream-trace.svg`

### Task 3: Create mini-emulator feed() dispatch flowchart and verification SVG → verify: `xmllint --noout public/images/notes/terminal/mini-emulator-feed-dispatch.svg` and `rsvg-convert public/images/notes/terminal/mini-emulator-feed-dispatch.svg -o /tmp/verify-c2-mini-emulator-feed-dispatch.png` exit 0 and `/tmp/verify-c2-mini-emulator-feed-dispatch.png` exists

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/mini-emulator-feed-dispatch.svg`

- [ ] Step 1: Write `public/images/notes/terminal/mini-emulator-feed-dispatch.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="480" viewBox="0 0 960 480" role="img" aria-label="Flowchart of feed() dispatching bytes to CR, CSI parameter parser and H/G/C/m handlers, or draw(), paired with a side-by-side match check of the real terminal and emulator output for OK and X">
  <defs>
    <marker id="arr-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#8C93BA"/>
    </marker>
    <marker id="arr-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8"/>
    </marker>
    <marker id="arr-yellow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#F2C47E"/>
    </marker>
    <marker id="arr-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#8BD5A8"/>
    </marker>
  </defs>

  <rect x="1" y="1" width="958" height="478" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">c2_s1_ex1.c: feed() byte dispatch flow and real vs emulator check</text>

  <!-- Panel 1: feed() dispatch flowchart -->
  <rect x="28" y="58" width="904" height="236" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="82" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">1. How feed() routes each byte in the stream</text>

  <!-- Start node -->
  <rect x="46" y="156" width="114" height="58" rx="8" fill="#1E2437" stroke="#B49CF5" stroke-width="1.5"/>
  <text x="103" y="182" text-anchor="middle" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">next byte</text>
  <text x="103" y="201" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">c = s[i++]</text>

  <!-- Three branch paths -->
  <path d="M 160 172 L 194 172 L 194 118 L 224 118" fill="none" stroke="#38BDF8" stroke-width="1.8" marker-end="url(#arr-cyan)"/>
  <line x1="160" y1="185" x2="224" y2="185" stroke="#F2C47E" stroke-width="1.8" marker-end="url(#arr-yellow)"/>
  <path d="M 160 198 L 194 198 L 194 252 L 224 252" fill="none" stroke="#8BD5A8" stroke-width="1.8" marker-end="url(#arr-green)"/>

  <!-- Branch 1: \r -->
  <rect x="232" y="96" width="118" height="44" rx="7" fill="#1E2437" stroke="#38BDF8" stroke-width="1.3"/>
  <text x="291" y="123" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">c == '\r'</text>
  <line x1="352" y1="118" x2="394" y2="118" stroke="#38BDF8" stroke-width="1.6" marker-end="url(#arr-cyan)"/>
  <rect x="402" y="96" width="144" height="44" rx="7" fill="#141A2B" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="474" y="123" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">t-&gt;x = 0</text>

  <!-- Branch 2: ESC [ ... -->
  <rect x="232" y="162" width="118" height="46" rx="7" fill="#1E2437" stroke="#F2C47E" stroke-width="1.3"/>
  <text x="291" y="185" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">ESC [</text>
  <text x="291" y="201" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">CSI start</text>
  <line x1="352" y1="185" x2="394" y2="185" stroke="#F2C47E" stroke-width="1.6" marker-end="url(#arr-yellow)"/>

  <rect x="402" y="162" width="166" height="46" rx="7" fill="#1E2437" stroke="#F2C47E" stroke-width="1.3"/>
  <text x="485" y="183" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">parse digits</text>
  <text x="485" y="199" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">p = p * 10 + d</text>
  <line x1="570" y1="185" x2="606" y2="185" stroke="#F2C47E" stroke-width="1.6" marker-end="url(#arr-yellow)"/>

  <rect x="614" y="162" width="84" height="46" rx="7" fill="#1E2437" stroke="#B49CF5" stroke-width="1.4"/>
  <text x="656" y="183" text-anchor="middle" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">csi()</text>
  <text x="656" y="199" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">final</text>

  <!-- csi() split to H/G/C and m -->
  <path d="M 698 176 L 726 176 L 726 146 L 750 146" fill="none" stroke="#38BDF8" stroke-width="1.6" marker-end="url(#arr-cyan)"/>
  <path d="M 698 194 L 726 194 L 726 220 L 750 220" fill="none" stroke="#F2C47E" stroke-width="1.6" marker-end="url(#arr-yellow)"/>

  <rect x="758" y="124" width="156" height="42" rx="7" fill="#141A2B" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="836" y="143" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">H / G / C</text>
  <text x="836" y="159" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">move x, y</text>

  <rect x="758" y="198" width="156" height="42" rx="7" fill="#141A2B" stroke="#F2C47E" stroke-width="1.2"/>
  <text x="836" y="217" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">m -> sgr()</text>
  <text x="836" y="233" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">update fg, bg</text>

  <!-- Branch 3: Printable -->
  <rect x="232" y="230" width="118" height="44" rx="7" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.3"/>
  <text x="291" y="257" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">else</text>
  <line x1="352" y1="252" x2="394" y2="252" stroke="#8BD5A8" stroke-width="1.6" marker-end="url(#arr-green)"/>
  <rect x="402" y="230" width="296" height="44" rx="7" fill="#141A2B" stroke="#8BD5A8" stroke-width="1.2"/>
  <text x="550" y="257" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">draw(): ch[y][x]=c, cfg=fg, x++</text>

  <!-- Panel 2: Real terminal vs Emulator verification -->
  <rect x="28" y="308" width="904" height="154" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="332" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">2. Same stream checked twice: ESC[1;1H ESC[32m OK ESC[3C ESC[39m X</text>

  <!-- Left: Real terminal -->
  <rect x="46" y="346" width="336" height="98" rx="8" fill="#0B0F19" stroke="#2A3150" stroke-width="1.2"/>
  <text x="64" y="368" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Real terminal (row 1)</text>
  <text x="64" y="400" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="18" font-weight="700">OK</text>
  <rect x="92" y="382" width="44" height="22" rx="4" fill="#141A2B" stroke="#38BDF8" stroke-width="1" stroke-dasharray="3 2"/>
  <text x="114" y="397" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">+3</text>
  <text x="144" y="400" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="18" font-weight="700">X</text>
  <text x="64" y="428" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">OK green at x=0..1, X default at x=5</text>

  <!-- Match badge in center -->
  <line x1="384" y1="395" x2="416" y2="395" stroke="#8BD5A8" stroke-width="1.8"/>
  <rect x="416" y="378" width="90" height="34" rx="17" fill="#8BD5A8" fill-opacity="0.18" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="461" y="400" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">MATCH</text>
  <line x1="506" y1="395" x2="538" y2="395" stroke="#8BD5A8" stroke-width="1.8"/>

  <!-- Right: Emulator output -->
  <rect x="540" y="346" width="374" height="98" rx="8" fill="#0B0F19" stroke="#8BD5A8" stroke-width="1.3"/>
  <text x="558" y="368" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">Emulator show() output</text>
  <text x="558" y="396" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">|OK   X         |  <tspan fill="#8BD5A8" font-weight="700">22</tspan><tspan fill="#8C93BA">................</tspan></text>
  <text x="558" y="416" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">cursor (6, 0)  fg -1  bg -1</text>
  <text x="558" y="434" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">2 = green, '.' = default (-1)</text>
</svg>
```

- [ ] Step 2: Run `xmllint --noout public/images/notes/terminal/mini-emulator-feed-dispatch.svg`
- [ ] Step 3: Run `rsvg-convert public/images/notes/terminal/mini-emulator-feed-dispatch.svg -o /tmp/verify-c2-mini-emulator-feed-dispatch.png` and inspect via `read_file`
- [ ] Step 4: Commit `public/images/notes/terminal/mini-emulator-feed-dispatch.svg`

### Task 4: Write Terminal as state machine article embedding all three SVGs → verify: `ASTRO_TELEMETRY_DISABLED=1 npm run build && npm test` exit 0 and `grep -c '/images/notes/terminal/.*\.svg' src/content/notes/terminal/06-terminal-as-state-machine.md` is at least 3

**Blocked by:** Task 1, Task 2, Task 3

**Files:**
- Create: `src/content/notes/terminal/06-terminal-as-state-machine.md`

- [ ] Step 1: Write `src/content/notes/terminal/06-terminal-as-state-machine.md`:

```markdown
---
title: "Terminal as state machine"
date: 2026-12-08
tag: ["terminal", "libterm", "c"]
summary: "Model a terminal as a small state machine tracking cursor position and active colors, trace how each byte updates state, and build a 60-line C emulator to check your model against a real terminal."
part: 6
draft: true
---

In the [previous part](/blog/terminal/05-escape-sequence-part-4/), we learned how SGR color codes work, why color state carries straight through cursor moves, and how a renderer pairs a cursor cache with a color cache to cut output bytes. Now we step back and look at the terminal itself as a small state machine. Every optimization in terminal rendering depends on your program's local cache matching what the terminal actually remembers. In this part, we map out exactly which inputs change which parts of terminal state, trace a full stream step by step, predict a stream on paper, and write a 60-line C emulator so we can test our mental model directly against a real terminal.

## Two rules behind every cache

A state machine is anything that holds a current state and moves to a new state for each input it receives. Here, the input is the byte stream your program writes, and the state is what the terminal remembers between bytes.

1. The terminal holds a small piece of state, mainly cursor `x`, cursor `y`, foreground color `fg`, and background color `bg`. Every byte you send either changes part of that state or draws a character using it.
2. A renderer's caches (`cur_x`, `cur_y`, `cur_fg`, `cur_bg`) are a copy of that state kept inside your own program. Every optimization (skipping redundant moves, picking `CUF` over `CUP`, or omitting repeated SGR) only stays accurate while that copy matches the real terminal.

## What each input changes

Each kind of byte or CSI command touches a narrow slice of the terminal's state. In the table below, `-` means that part of the state stays unchanged:

| Input | `x` | `y` | `fg` / `bg` | Draws? |
|---|---|---|---|---|
| Printable byte | `x + 1` | `-` | `-` | yes, at `(x, y)` in `fg` / `bg` |
| `\r` | `0` | `-` | `-` | no |
| `CUP` (`ESC[r;cH`) | `c - 1` | `r - 1` | `-` | no |
| `CHA` (`ESC[cG`) | `c - 1` | `-` | `-` | no |
| `CUF` (`ESC[nC`) | `x + n` | `-` | `-` | no |
| `SGR` (`ESC[...m`) | `-` | `-` | changed | no |

Notice the clean separation: cursor moves never change colors, and SGR sequences never move the cursor. Only printable bytes do both jobs at once, drawing a glyph using the current colors and advancing `x` by one column.

<img width="960" height="430" alt="State machine flow showing how cursor moves update only x and y, SGR updates only fg and bg, and printable bytes both draw using fg and bg and advance x by 1, mirrored by a renderer cache." src="/images/notes/terminal/state-machine-input-transitions.svg" loading="lazy" decoding="async" />

## Tracing one stream step by step

Walk through this stream from left to right starting from an unknown terminal state (`?`), using zero-based `(x, y)` coordinates:

```text
ESC[2;3H   ESC[31m   H   i   ESC[5G   ESC[0m   !
```

Each row shows the terminal's state right after processing that input:

| Input | `x` | `y` | `fg` | `bg` | Screen change |
|---|---:|---:|---|---|---|
| (start) | `?` | `?` | `?` | `?` | `-` |
| `ESC[2;3H` | `2` | `1` | `?` | `?` | `-` |
| `ESC[31m` | `2` | `1` | red | `?` | `-` |
| `H` | `3` | `1` | red | `?` | `'H'` in red at `(2, 1)` |
| `i` | `4` | `1` | red | `?` | `'i'` in red at `(3, 1)` |
| `ESC[5G` | `4` | `1` | red | `?` | `-` (already at column 5, nothing changes) |
| `ESC[0m` | `4` | `1` | default | default | `-` |
| `!` | `5` | `1` | default | default | `'!'` in default at `(4, 1)` |

Two details stand out right away:

- `ESC[5G` did nothing at all, because drawing `H` and `i` had already left the cursor at zero-based `x = 4` (one-based column 5). A paint cache catches this exact case with a simple `x != cur_x || y != cur_y` guard and drops the 4-byte move completely.
- `ESC[0m` reset `bg` to default as well, even though nothing in the stream had set a background color. Reset updates the entire color state at once.

<img width="960" height="460" alt="Step-by-step state evolution across ESC[2;3H, ESC[31m, H, i, ESC[5G, ESC[0m, and ! showing x, y, fg, bg registers, the skippable ESC[5G no-op, the full ESC[0m reset, and the resulting row 1 cells." src="/images/notes/terminal/state-machine-stream-trace.svg" loading="lazy" decoding="async" />

### Predict one on paper first

Before writing code, trace this stream from an unknown starting state:

```text
ESC[1;1H   ESC[32m   OK   ESC[3C   ESC[39m   X
```

Where is `X` drawn in zero-based `(x, y)`, and in which foreground color?

---

`X` lands at `(5, 0)` in the default foreground color:

1. `ESC[1;1H` places the cursor at `(0, 0)`, and `ESC[32m` sets the foreground to green.
2. `OK` draws at `x = 0` and `x = 1`, advancing the cursor to `x = 2`.
3. `ESC[3C` moves three columns right to `x = 5` while keeping `y = 0`.
4. `ESC[39m` restores the foreground to default right before `X` draws at `(5, 0)`, leaving the cursor at `(6, 0)`.

## Exercise 1: A tiny terminal emulator in C

Now we turn the transition table above into runnable C code. Having a tiny reference emulator lets you feed any byte stream through your mental model and check whether it agrees with what your real terminal draws.

The program below sends the exact stream from the prediction above twice: first straight to your real terminal, and then through a 60-line state machine that prints both the screen grid and the foreground color map it computed. If both match, your model of the terminal is right.

Create a file called `c2_s1_ex1.c`:

```c
#include <stdio.h>
#include <string.h>

#define W 20
#define H 4

/* The terminal state a renderer caches, plus a screen buffer. */
struct term {
  int x, y;       /* cursor, 0-based */
  int fg, bg;     /* -1 = default, 0..7 = color */
  char ch[H][W];  /* what is drawn in each cell */
  int cfg[H][W];  /* the fg each cell was drawn with */
};

static void term_init(struct term *t) {
  t->x = t->y = 0;
  t->fg = t->bg = -1;
  for (int y = 0; y < H; y++)
    for (int x = 0; x < W; x++) {
      t->ch[y][x] = ' ';
      t->cfg[y][x] = -1;
    }
}

static int clamp(int v, int lo, int hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/* A printable byte: draw it with the current colors, then move right. */
static void draw(struct term *t, char c) {
  if (t->x < W) { /* past the right edge: skip for now */
    t->ch[t->y][t->x] = c;
    t->cfg[t->y][t->x] = t->fg;
  }
  t->x++;
}

static void sgr(struct term *t, const int *p, int np) {
  if (np == 0) { /* ESC[m means ESC[0m */
    t->fg = t->bg = -1;
    return;
  }
  for (int i = 0; i < np; i++) {
    int v = p[i];
    if (v == 0) t->fg = t->bg = -1;
    else if (v >= 30 && v <= 37) t->fg = v - 30;
    else if (v == 39) t->fg = -1;
    else if (v >= 40 && v <= 47) t->bg = v - 40;
    else if (v == 49) t->bg = -1;
  }
}

/* One complete CSI sequence: run what the final byte asks for. */
static void csi(struct term *t, char final, const int *p, int np) {
  int a = np > 0 && p[0] > 0 ? p[0] : 1; /* missing or 0 means 1 */
  int b = np > 1 && p[1] > 0 ? p[1] : 1;
  switch (final) {
  case 'H': t->y = clamp(a - 1, 0, H - 1); t->x = clamp(b - 1, 0, W - 1); break;
  case 'G': t->x = clamp(a - 1, 0, W - 1); break;
  case 'C': t->x = clamp(t->x + a, 0, W - 1); break;
  case 'm': sgr(t, p, np); break;
  }
}

/* Feed a byte stream through the state machine. */
static void feed(struct term *t, const char *s, size_t n) {
  size_t i = 0;
  while (i < n) {
    char c = s[i++];
    if (c == '\r') {
      t->x = 0;
    } else if (c == '\x1b' && i < n && s[i] == '[') {
      i++; /* skip '[' */
      int p[8] = {0}, np = 0, have = 0;
      while (i < n && (s[i] < 0x40 || s[i] > 0x7e)) { /* until the final byte */
        if (s[i] >= '0' && s[i] <= '9') {
          if (np < 8) p[np] = p[np] * 10 + (s[i] - '0');
          have = 1;
        } else if (s[i] == ';') {
          np++;
          have = 1;
        }
        i++;
      }
      if (have) np++; /* count the last parameter */
      if (np > 8) np = 8;
      if (i < n) csi(t, s[i++], p, np);
    } else {
      draw(t, c);
    }
  }
}

static void show(const struct term *t) {
  for (int y = 0; y < H; y++) {
    printf("|");
    for (int x = 0; x < W; x++) putchar(t->ch[y][x]);
    printf("|   ");
    for (int x = 0; x < W; x++) /* '.' default fg, digit = color */
      putchar(t->cfg[y][x] < 0 ? '.' : '0' + t->cfg[y][x]);
    printf("\n");
  }
  printf("cursor (%d, %d)  fg %d  bg %d\n", t->x, t->y, t->fg, t->bg);
}

int main(void) {
  const char *stream = "\x1b[1;1H\x1b[32mOK\x1b[3C\x1b[39mX";

  /* 1. The real terminal. */
  printf("\x1b[2J");
  fputs(stream, stdout);
  printf("\x1b[0m\x1b[3;1H");

  /* 2. Our model of it. */
  struct term t;
  term_init(&t);
  feed(&t, stream, strlen(stream));
  show(&t);
  return 0;
}
```

### How `feed()` routes each byte

Every byte in the stream enters `feed()` and follows one of three paths:

| Byte | Goes to | What changes |
|---|---|---|
| `\r` | inline branch | `t->x = 0` |
| `ESC [` ... | `csi()` | `H`, `G`, and `C` move `(x, y)`, while `m` calls `sgr()` for colors |
| Anything else | `draw()` | writes the glyph and current `fg` into `(x, y)`, then advances `x + 1` |

Inside the `ESC [` branch, the parameter loop runs the integer-to-ASCII trick from earlier in reverse: `p[np] = p[np] * 10 + (s[i] - '0')` turns `"14"` into `14` (first `1`, then `1 * 10 + 4`). It keeps reading until it hits a final byte in the CSI final range `0x40` to `0x7E`, then hands the parsed parameter array to `csi()`.

<img width="960" height="480" alt="Flowchart of feed() dispatching bytes to CR, CSI parameter parser and H/G/C/m handlers, or draw(), paired with a side-by-side match check of the real terminal and emulator output for OK and X." src="/images/notes/terminal/mini-emulator-feed-dispatch.svg" loading="lazy" decoding="async" />

Compile and run the program:

```bash
cc -std=c11 -Wall -o c2_s1_ex1 c2_s1_ex1.c
./c2_s1_ex1
```

On row 1, your real terminal draws a green `OK`, three blank cells, and a plain `X`. Starting at row 3, the emulator prints its computed buffer alongside its color map:

```text
|OK   X              |   22..................
|                    |   ....................
|                    |   ....................
|                    |   ....................
cursor (6, 0)  fg -1  bg -1
```

In the right-hand map, `2` means green (color index `2`, corresponding to `ESC[32m`) and `.` means default foreground (`-1`). The emulator matches the real terminal cell for cell: `OK` sits in green at `x = 0` and `x = 1`, `X` lands at `x = 5` in default foreground, and the cursor finishes at `(6, 0)`.

## Putting it all together

Every byte sent to a terminal is an instruction to a small state machine. Cursor moves touch only `(x, y)`, SGR codes touch only `(fg, bg)`, and printable characters draw using the active colors before stepping `x` forward. Once you can trace that state machine on paper and mirror it in a 60-line emulator, you have the exact foundation needed to reason about edge cases like right-margin wrapping and cache desynchronization.

## Further reading

- [XTerm Control Sequences](https://invisible-island.net/xterm/ctlseqs/ctlseqs.html): CSI cursor movement (`CUP`, `CHA`, `CUF`) and `CSI Pm m` (SGR)
- [VT100.net DEC ANSI Parser](https://vt100.net/emu/dec_ansi_parser): Paul Williams's classic state diagram for terminal escape sequence parsing
```

- [ ] Step 2: Verify `grep -c '/images/notes/terminal/.*\.svg' src/content/notes/terminal/06-terminal-as-state-machine.md` is at least 3, every referenced SVG exists under `public/` with matching dimensions, zero internal `libterm` symbol references appear outside frontmatter `tag`, and `## Further reading` is the final H2
- [ ] Step 3: Extract `c2_s1_ex1.c` from `src/content/notes/terminal/06-terminal-as-state-machine.md`, compile with `cc -std=c11 -Wall -Wextra -o /tmp/c2_s1_ex1 /tmp/c2_s1_ex1.c`, and run `/tmp/c2_s1_ex1`
- [ ] Step 4: Run `ASTRO_TELEMETRY_DISABLED=1 npm run build && npm test`
- [ ] Step 5: Commit `src/content/notes/terminal/06-terminal-as-state-machine.md`
