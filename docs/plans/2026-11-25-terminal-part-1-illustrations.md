# terminal-part-1-illustrations: Implementation plan

**Spec:** docs/specs/2026-11-25-terminal-part-1-illustrations-design.md
**Goal:** Add four standalone dark-theme SVG illustrations to Part 1 of the terminal notes series so readers can visually trace terminals, PTYs, standard streams, and byte streams.
**Architecture:** Four self-contained SVG files live in `public/images/notes/terminal/` using the site's dark palette from `src/styles/tokens.css`. `src/content/notes/terminal/part-1-what-exactly-is-a-terminal.md` embeds them with standard lazy-loaded `<img>` tags matching existing note conventions, leaving Astro layouts, CSS, and `package.json` untouched.

## Global constraints
- Zero new runtime or dev dependencies (`package.json` stays unchanged).
- Page size budgets in `scripts/size.mjs` (30KB gzipped HTML, 6KB gzipped JS, 15KB gzipped CSS) must keep passing.
- Visual palette comes directly from `src/styles/tokens.css`: `#0B0F19` canvas, `#0F1422` surface panels, `#2A3150` borders, `#1E2437` highlight fills, `#D8D9F7` primary text, `#F1F5FF` headings, `#8C93BA` muted labels, `#7AA2F7` blue, `#38BDF8` cyan, `#8BD5A8` green, `#B49CF5` magenta, `#F2C47E` yellow, and `#F27A9B` red.
- External SVGs loaded through `<img>` cannot use the parent page's `@fontsource/jetbrains-mono` webfont, so every SVG uses `font-family="JetBrains Mono, ui-monospace, monospace"` with conservative character widths and generous padding inside boxes to avoid text clipping on any monospace fallback font.
- Every `<img>` tag includes descriptive `alt` text, explicit `width` and `height` matching the SVG `viewBox`, `loading="lazy"`, and `decoding="async"`.
- Run limits: at most 3 verify rounds, at most $0 on paid runs.

### Task 1: Create terminal-emulator-shell.svg → verify: XML parse and rsvg-convert export exit 0 and output PNG is non-empty

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/terminal-emulator-shell.svg`

- [ ] Step 1: Create `public/images/notes/terminal/terminal-emulator-shell.svg` with the following SVG markup:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="390" viewBox="0 0 960 390" role="img" aria-label="How a terminal emulator, terminal interface, and shell work together">
  <defs>
    <marker id="arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8"/>
    </marker>
    <marker id="arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#8BD5A8"/>
    </marker>
  </defs>

  <rect x="1" y="1" width="958" height="388" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">terminal emulator, terminal interface, and shell</text>

  <!-- Box 1: Terminal Emulator -->
  <rect x="28" y="68" width="252" height="224" rx="10" fill="#0F1422" stroke="#B49CF5" stroke-width="1.5"/>
  <rect x="44" y="84" width="166" height="24" rx="5" fill="#1E2437"/>
  <text x="54" y="100" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">PRESENTATION LAYER</text>
  <text x="44" y="132" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="16" font-weight="700">Terminal Emulator</text>
  <text x="44" y="154" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">Kitty, Alacritty, Ghostty</text>
  <line x1="44" y1="168" x2="264" y2="168" stroke="#2A3150" stroke-width="1"/>
  <text x="44" y="192" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">- Captures keys &amp; mouse</text>
  <text x="44" y="216" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">- Parses escape codes</text>
  <text x="44" y="240" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">- Draws text &amp; colors</text>
  <text x="44" y="264" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Does not run shell commands</text>

  <!-- Box 2: Terminal -->
  <rect x="354" y="68" width="252" height="224" rx="10" fill="#0F1422" stroke="#38BDF8" stroke-width="1.5"/>
  <rect x="370" y="84" width="196" height="24" rx="5" fill="#1E2437"/>
  <text x="380" y="100" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">COMMUNICATION INTERFACE</text>
  <text x="370" y="132" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="16" font-weight="700">Terminal (PTY)</text>
  <text x="370" y="154" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">/dev/pts/3  (or CON)</text>
  <line x1="370" y1="168" x2="590" y2="168" stroke="#2A3150" stroke-width="1"/>
  <text x="370" y="192" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">- Exposed as a device file</text>
  <text x="370" y="216" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">- Managed by OS kernel</text>
  <text x="370" y="240" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">- Carries raw bytes</text>
  <text x="370" y="264" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Shared OS abstraction</text>

  <!-- Box 3: Shell or App -->
  <rect x="680" y="68" width="252" height="224" rx="10" fill="#0F1422" stroke="#8BD5A8" stroke-width="1.5"/>
  <rect x="696" y="84" width="154" height="24" rx="5" fill="#1E2437"/>
  <text x="706" y="100" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700">APPLICATION LAYER</text>
  <text x="696" y="132" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="16" font-weight="700">Shell or TUI App</text>
  <text x="696" y="154" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">Bash, Zsh, Vim, htop</text>
  <line x1="696" y1="168" x2="916" y2="168" stroke="#2A3150" stroke-width="1"/>
  <text x="696" y="192" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">- Reads input bytes</text>
  <text x="696" y="216" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">- Runs commands (ls)</text>
  <text x="696" y="240" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">- Writes text + ANSI</text>
  <text x="696" y="264" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Apps can run without a shell</text>

  <!-- Gap 1 arrows (x=280..354) -->
  <line x1="284" y1="154" x2="346" y2="154" stroke="#38BDF8" stroke-width="2" marker-end="url(#arrow-cyan)"/>
  <text x="317" y="144" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">"ls\n"</text>
  <line x1="350" y1="226" x2="288" y2="226" stroke="#8BD5A8" stroke-width="2" marker-end="url(#arrow-green)"/>
  <text x="317" y="246" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">output</text>

  <!-- Gap 2 arrows (x=606..680) -->
  <line x1="610" y1="154" x2="672" y2="154" stroke="#38BDF8" stroke-width="2" marker-end="url(#arrow-cyan)"/>
  <text x="643" y="144" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">input</text>
  <line x1="676" y1="226" x2="614" y2="226" stroke="#8BD5A8" stroke-width="2" marker-end="url(#arrow-green)"/>
  <text x="643" y="246" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">bytes</text>

  <!-- Bottom flow summary -->
  <rect x="28" y="314" width="904" height="56" rx="8" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="48" y="337" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">
    <tspan fill="#38BDF8">You type "ls"</tspan>
    <tspan fill="#8C93BA">  -&gt;  </tspan>
    <tspan fill="#B49CF5">Emulator sends bytes</tspan>
    <tspan fill="#8C93BA">  -&gt;  </tspan>
    <tspan fill="#F2C47E">/dev/pts/3</tspan>
    <tspan fill="#8C93BA">  -&gt;  </tspan>
    <tspan fill="#8BD5A8">Shell executes ls</tspan>
    <tspan fill="#8C93BA">  -&gt;  </tspan>
    <tspan fill="#B49CF5">Emulator draws screen</tspan>
  </text>
  <text x="48" y="358" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Your program never draws pixels. It writes bytes to the terminal and lets the emulator render them.</text>
</svg>
```

- [ ] Step 2: Run `python3 -c "import xml.etree.ElementTree as ET; r = ET.parse('public/images/notes/terminal/terminal-emulator-shell.svg').getroot(); assert r.attrib['width']=='960' and r.attrib['height']=='390' and r.attrib['viewBox']=='0 0 960 390'" && rsvg-convert public/images/notes/terminal/terminal-emulator-shell.svg -o /tmp/check-terminal-emulator-shell.png && test -s /tmp/check-terminal-emulator-shell.png`
- [ ] Step 3: Commit `public/images/notes/terminal/terminal-emulator-shell.svg` with message `docs(terminal): add terminal-emulator-shell diagram`.

### Task 2: Create tty-pty-flow.svg → verify: XML parse and rsvg-convert export exit 0 and output PNG is non-empty

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/tty-pty-flow.svg`

- [ ] Step 1: Create `public/images/notes/terminal/tty-pty-flow.svg` with the following SVG markup:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="470" viewBox="0 0 960 470" role="img" aria-label="Pseudoterminal bidirectional flow through PTY master, OS kernel, and PTY slave, plus writing directly to /dev/pts/3 from another terminal">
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
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">inside a pseudoterminal (pty): master, kernel, slave, and direct device writes</text>

  <!-- Terminal Emulator -->
  <rect x="28" y="88" width="186" height="196" rx="10" fill="#0F1422" stroke="#B49CF5" stroke-width="1.5"/>
  <text x="44" y="116" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">Terminal 1</text>
  <text x="44" y="136" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Emulator (Kitty)</text>
  <rect x="44" y="154" width="154" height="36" rx="6" fill="#1E2437"/>
  <text x="54" y="177" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">1. Key pressed</text>
  <rect x="44" y="218" width="154" height="36" rx="6" fill="#1E2437"/>
  <text x="54" y="241" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">4. Render screen</text>

  <!-- OS Kernel container -->
  <rect x="272" y="66" width="416" height="240" rx="10" fill="#0F1422" stroke="#38BDF8" stroke-width="1.5" stroke-dasharray="6 4"/>
  <text x="290" y="92" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">OS KERNEL  (PTY PAIR)</text>

  <!-- PTY Master -->
  <rect x="290" y="108" width="134" height="176" rx="8" fill="#1E2437" stroke="#7AA2F7" stroke-width="1.5"/>
  <text x="357" y="136" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">PTY Master</text>
  <text x="357" y="156" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">emulator side</text>
  <line x1="306" y1="170" x2="408" y2="170" stroke="#2A3150" stroke-width="1"/>
  <text x="357" y="196" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">receives keys</text>
  <text x="357" y="244" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">delivers output</text>

  <!-- PTY Slave -->
  <rect x="536" y="108" width="134" height="176" rx="8" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="603" y="136" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">PTY Slave</text>
  <text x="603" y="156" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">/dev/pts/3</text>
  <line x1="552" y1="170" x2="654" y2="170" stroke="#2A3150" stroke-width="1"/>
  <text x="603" y="196" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">app reads</text>
  <text x="603" y="244" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">app writes</text>

  <!-- Kernel internal arrows -->
  <line x1="428" y1="172" x2="528" y2="172" stroke="#38BDF8" stroke-width="2" marker-end="url(#arrow-cyan)"/>
  <text x="480" y="162" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">line discipline</text>
  <text x="480" y="188" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">input bytes</text>

  <line x1="532" y1="236" x2="432" y2="236" stroke="#8BD5A8" stroke-width="2" marker-end="url(#arrow-green)"/>
  <text x="480" y="226" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">output bytes</text>

  <!-- Shell / App -->
  <rect x="746" y="88" width="186" height="196" rx="10" fill="#0F1422" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="762" y="116" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">Shell / App</text>
  <text x="762" y="136" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Bash, Vim, libterm</text>
  <rect x="762" y="154" width="154" height="36" rx="6" fill="#1E2437"/>
  <text x="772" y="177" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">2. Read stdin</text>
  <rect x="762" y="218" width="154" height="36" rx="6" fill="#1E2437"/>
  <text x="772" y="241" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">3. Write stdout</text>

  <!-- Emulator <-> PTY Master arrows -->
  <line x1="218" y1="172" x2="282" y2="172" stroke="#38BDF8" stroke-width="2" marker-end="url(#arrow-cyan)"/>
  <text x="250" y="162" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">bytes</text>
  <line x1="286" y1="236" x2="222" y2="236" stroke="#8BD5A8" stroke-width="2" marker-end="url(#arrow-green)"/>
  <text x="250" y="252" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">bytes</text>

  <!-- PTY Slave <-> Shell arrows -->
  <line x1="674" y1="172" x2="738" y2="172" stroke="#38BDF8" stroke-width="2" marker-end="url(#arrow-cyan)"/>
  <text x="706" y="162" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">read()</text>
  <line x1="742" y1="236" x2="678" y2="236" stroke="#8BD5A8" stroke-width="2" marker-end="url(#arrow-green)"/>
  <text x="706" y="252" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">write()</text>

  <!-- Direct PTY write experiment -->
  <rect x="28" y="340" width="490" height="104" rx="10" fill="#0F1422" stroke="#F2C47E" stroke-width="1.5"/>
  <text x="46" y="366" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">Direct write from Terminal 2</text>
  <rect x="46" y="378" width="454" height="32" rx="6" fill="#1E2437"/>
  <text x="58" y="399" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">echo "Hello from another terminal!" &gt; /dev/pts/3</text>
  <text x="46" y="430" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Writes bytes straight to Terminal 1's slave device</text>

  <!-- Yellow path from Terminal 2 up into PTY Slave -->
  <path d="M 518 394 L 603 394 L 603 292" fill="none" stroke="#F2C47E" stroke-width="2" marker-end="url(#arrow-yellow)"/>
  <text x="560" y="384" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">direct</text>

  <!-- Explanation box on bottom right -->
  <rect x="636" y="340" width="296" height="104" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="654" y="366" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">Why the message appears:</text>
  <text x="654" y="390" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Bytes written to /dev/pts/3 go</text>
  <text x="654" y="408" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">back through PTY Master, so</text>
  <text x="654" y="426" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Terminal 1 renders them directly.</text>
</svg>
```

- [ ] Step 2: Run `python3 -c "import xml.etree.ElementTree as ET; r = ET.parse('public/images/notes/terminal/tty-pty-flow.svg').getroot(); assert r.attrib['width']=='960' and r.attrib['height']=='470' and r.attrib['viewBox']=='0 0 960 470'" && rsvg-convert public/images/notes/terminal/tty-pty-flow.svg -o /tmp/check-tty-pty-flow.png && test -s /tmp/check-tty-pty-flow.png`
- [ ] Step 3: Commit `public/images/notes/terminal/tty-pty-flow.svg` with message `docs(terminal): add tty-pty-flow diagram`.

### Task 3: Create standard-streams.svg → verify: XML parse and rsvg-convert export exit 0 and output PNG is non-empty

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/standard-streams.svg`

- [ ] Step 1: Create `public/images/notes/terminal/standard-streams.svg` with the following SVG markup:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="490" viewBox="0 0 960 490" role="img" aria-label="Standard input, output, and error file descriptors connected to a terminal, redirected to a file, or piped between programs">
  <defs>
    <marker id="arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8"/>
    </marker>
    <marker id="arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#8BD5A8"/>
    </marker>
    <marker id="arrow-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#F27A9B"/>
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
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">standard streams (fd 0, 1, 2): same program, different destinations</text>

  <!-- Row 1: Default Terminal -->
  <rect x="28" y="62" width="904" height="128" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="88" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">1. Default: connected to a terminal</text>
  <rect x="748" y="70" width="166" height="24" rx="5" fill="#1E2437" stroke="#8BD5A8" stroke-width="1"/>
  <text x="831" y="86" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">isatty(1) == 1</text>

  <rect x="46" y="106" width="184" height="66" rx="8" fill="#1E2437" stroke="#38BDF8" stroke-width="1.5"/>
  <text x="138" y="134" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">Terminal</text>
  <text x="138" y="154" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">/dev/pts/3 (keys)</text>

  <line x1="234" y1="139" x2="342" y2="139" stroke="#38BDF8" stroke-width="2" marker-end="url(#arrow-cyan)"/>
  <text x="290" y="129" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">0: stdin</text>

  <rect x="350" y="106" width="212" height="66" rx="8" fill="#1E2437" stroke="#B49CF5" stroke-width="1.5"/>
  <text x="456" y="134" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14" font-weight="700">Your Process</text>
  <text x="456" y="154" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">read(0) / write(1, 2)</text>

  <line x1="566" y1="124" x2="692" y2="124" stroke="#8BD5A8" stroke-width="2" marker-end="url(#arrow-green)"/>
  <text x="630" y="116" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">1: stdout</text>
  <line x1="566" y1="154" x2="692" y2="154" stroke="#F27A9B" stroke-width="2" marker-end="url(#arrow-red)"/>
  <text x="630" y="170" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">2: stderr</text>

  <rect x="700" y="106" width="214" height="66" rx="8" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="807" y="134" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">Terminal</text>
  <text x="807" y="154" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">/dev/pts/3 (screen)</text>

  <!-- Row 2: File Redirection -->
  <rect x="28" y="206" width="904" height="128" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="232" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">2. File redirection:  echo "Hello, world!" &gt; output.txt</text>
  <rect x="748" y="214" width="166" height="24" rx="5" fill="#1E2437" stroke="#F2C47E" stroke-width="1"/>
  <text x="831" y="230" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">isatty(1) == 0</text>

  <rect x="46" y="250" width="244" height="66" rx="8" fill="#1E2437" stroke="#B49CF5" stroke-width="1.5"/>
  <text x="168" y="278" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">echo "Hello, world!"</text>
  <text x="168" y="298" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">writes to fd 1 as usual</text>

  <line x1="294" y1="266" x2="438" y2="266" stroke="#F2C47E" stroke-width="2" marker-end="url(#arrow-yellow)"/>
  <text x="366" y="258" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">1: stdout</text>
  <rect x="446" y="248" width="468" height="32" rx="6" fill="#1E2437" stroke="#F2C47E" stroke-width="1.5"/>
  <text x="464" y="269" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">output.txt  (regular file, skip ANSI escapes)</text>

  <line x1="294" y1="302" x2="438" y2="302" stroke="#F27A9B" stroke-width="2" marker-end="url(#arrow-red)"/>
  <text x="366" y="294" text-anchor="middle" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">2: stderr</text>
  <rect x="446" y="286" width="468" height="32" rx="6" fill="#1E2437" stroke="#2A3150" stroke-width="1"/>
  <text x="464" y="307" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">/dev/pts/3  (errors still appear in terminal)</text>

  <!-- Row 3: Pipe -->
  <rect x="28" y="350" width="904" height="122" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="376" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">3. Pipe:  echo "Hello, world!" | cat</text>
  <rect x="748" y="358" width="166" height="24" rx="5" fill="#1E2437" stroke="#38BDF8" stroke-width="1"/>
  <text x="831" y="374" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">Unix pipeline</text>

  <rect x="46" y="394" width="150" height="60" rx="8" fill="#1E2437" stroke="#B49CF5" stroke-width="1.5"/>
  <text x="121" y="420" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">echo</text>
  <text x="121" y="439" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">writes fd 1</text>

  <line x1="200" y1="424" x2="292" y2="424" stroke="#38BDF8" stroke-width="2" marker-end="url(#arrow-cyan)"/>
  <text x="246" y="414" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">1: stdout</text>

  <rect x="300" y="394" width="164" height="60" rx="8" fill="#1E2437" stroke="#38BDF8" stroke-width="1.5" stroke-dasharray="5 3"/>
  <text x="382" y="420" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">Kernel Pipe</text>
  <text x="382" y="439" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">in-memory buffer</text>

  <line x1="468" y1="424" x2="560" y2="424" stroke="#38BDF8" stroke-width="2" marker-end="url(#arrow-cyan)"/>
  <text x="514" y="414" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">0: stdin</text>

  <rect x="568" y="394" width="136" height="60" rx="8" fill="#1E2437" stroke="#B49CF5" stroke-width="1.5"/>
  <text x="636" y="420" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">cat</text>
  <text x="636" y="439" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">reads fd 0</text>

  <line x1="708" y1="424" x2="770" y2="424" stroke="#8BD5A8" stroke-width="2" marker-end="url(#arrow-green)"/>
  <text x="739" y="414" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">fd 1</text>

  <rect x="778" y="394" width="136" height="60" rx="8" fill="#1E2437" stroke="#8BD5A8" stroke-width="1.5"/>
  <text x="846" y="420" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">Terminal</text>
  <text x="846" y="439" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">/dev/pts/3</text>
</svg>
```

- [ ] Step 2: Run `python3 -c "import xml.etree.ElementTree as ET; r = ET.parse('public/images/notes/terminal/standard-streams.svg').getroot(); assert r.attrib['width']=='960' and r.attrib['height']=='490' and r.attrib['viewBox']=='0 0 960 490'" && rsvg-convert public/images/notes/terminal/standard-streams.svg -o /tmp/check-standard-streams.png && test -s /tmp/check-standard-streams.png`
- [ ] Step 3: Commit `public/images/notes/terminal/standard-streams.svg` with message `docs(terminal): add standard-streams diagram`.

### Task 4: Create byte-stream-and-escape.svg → verify: XML parse and rsvg-convert export exit 0 and output PNG is non-empty

**Blocked by:** none

**Files:**
- Create: `public/images/notes/terminal/byte-stream-and-escape.svg`

- [ ] Step 1: Create `public/images/notes/terminal/byte-stream-and-escape.svg` with the following SVG markup:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540" role="img" aria-label="How a terminal interprets a byte stream: ASCII text and carriage return overwrite, UTF-8 byte length versus terminal cell width, and ANSI escape sequences for red text">
  <defs>
    <marker id="arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8"/>
    </marker>
  </defs>

  <rect x="1" y="1" width="958" height="538" rx="12" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>

  <line x1="1" y1="44" x2="959" y2="44" stroke="#2A3150" stroke-width="1"/>
  <circle cx="24" cy="22" r="5" fill="#F27A9B"/>
  <circle cx="42" cy="22" r="5" fill="#F2C47E"/>
  <circle cx="60" cy="22" r="5" fill="#8BD5A8"/>
  <text x="82" y="27" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13">the terminal is a stream of bytes: ascii, control characters, utf-8, and ansi escapes</text>

  <!-- Panel 1: ASCII + Control Character \r -->
  <rect x="28" y="62" width="904" height="142" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="88" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">1. Printable ASCII + control byte \r (0x0D)</text>

  <!-- Hello bytes -->
  <rect x="46" y="106" width="44" height="46" rx="6" fill="#1E2437" stroke="#7AA2F7" stroke-width="1"/>
  <text x="68" y="126" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">48</text>
  <text x="68" y="144" text-anchor="middle" fill="#7AA2F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">H</text>

  <rect x="96" y="106" width="44" height="46" rx="6" fill="#1E2437" stroke="#7AA2F7" stroke-width="1"/>
  <text x="118" y="126" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">65</text>
  <text x="118" y="144" text-anchor="middle" fill="#7AA2F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">e</text>

  <rect x="146" y="106" width="44" height="46" rx="6" fill="#1E2437" stroke="#7AA2F7" stroke-width="1"/>
  <text x="168" y="126" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">6C</text>
  <text x="168" y="144" text-anchor="middle" fill="#7AA2F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">l</text>

  <rect x="196" y="106" width="44" height="46" rx="6" fill="#1E2437" stroke="#7AA2F7" stroke-width="1"/>
  <text x="218" y="126" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">6C</text>
  <text x="218" y="144" text-anchor="middle" fill="#7AA2F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">l</text>

  <rect x="246" y="106" width="44" height="46" rx="6" fill="#1E2437" stroke="#7AA2F7" stroke-width="1"/>
  <text x="268" y="126" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">6F</text>
  <text x="268" y="144" text-anchor="middle" fill="#7AA2F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">o</text>

  <!-- CR control byte -->
  <rect x="304" y="106" width="60" height="46" rx="6" fill="#1E2437" stroke="#F2C47E" stroke-width="1.5"/>
  <text x="334" y="126" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">0D</text>
  <text x="334" y="144" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">\r CR</text>
  <text x="334" y="172" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">cursor -&gt; col 0</text>

  <!-- World bytes -->
  <rect x="378" y="106" width="44" height="46" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1"/>
  <text x="400" y="126" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">57</text>
  <text x="400" y="144" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">W</text>

  <rect x="428" y="106" width="44" height="46" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1"/>
  <text x="450" y="126" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">6F</text>
  <text x="450" y="144" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">o</text>

  <rect x="478" y="106" width="44" height="46" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1"/>
  <text x="500" y="126" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">72</text>
  <text x="500" y="144" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">r</text>

  <rect x="528" y="106" width="44" height="46" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1"/>
  <text x="550" y="126" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">6C</text>
  <text x="550" y="144" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">l</text>

  <rect x="578" y="106" width="44" height="46" rx="6" fill="#1E2437" stroke="#8BD5A8" stroke-width="1"/>
  <text x="600" y="126" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">64</text>
  <text x="600" y="144" text-anchor="middle" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">d</text>

  <text x="168" y="172" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">written first</text>
  <text x="500" y="172" text-anchor="middle" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">overwrites col 0..4</text>

  <line x1="636" y1="129" x2="692" y2="129" stroke="#38BDF8" stroke-width="2" marker-end="url(#arrow-cyan)"/>

  <rect x="702" y="96" width="212" height="92" rx="8" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>
  <text x="718" y="118" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">terminal screen:</text>
  <text x="718" y="146" fill="#8BD5A8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="18" font-weight="700">World</text>
  <text x="718" y="172" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">(not HelloWorld)</text>

  <!-- Panel 2: UTF-8 Bytes vs Screen Cells -->
  <rect x="28" y="220" width="904" height="136" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="246" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">2. UTF-8: bytes in memory vs character cells on screen</text>

  <!-- Card A -->
  <rect x="46" y="262" width="272" height="78" rx="8" fill="#1E2437" stroke="#2A3150" stroke-width="1"/>
  <text x="64" y="286" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="16" font-weight="700">A</text>
  <text x="90" y="286" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">U+0041</text>
  <text x="64" y="308" fill="#7AA2F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">41</text>
  <text x="64" y="328" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">1 byte</text>
  <rect x="226" y="276" width="32" height="32" rx="4" fill="#0B0F19" stroke="#38BDF8" stroke-width="1.2"/>
  <text x="242" y="297" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14">A</text>
  <text x="242" y="328" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">1 cell</text>

  <!-- Card CJK -->
  <rect x="344" y="262" width="272" height="78" rx="8" fill="#1E2437" stroke="#2A3150" stroke-width="1"/>
  <text x="362" y="286" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="16" font-weight="700">中</text>
  <text x="394" y="286" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">U+4E2D</text>
  <text x="362" y="308" fill="#7AA2F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">E4 B8 AD</text>
  <text x="362" y="328" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">3 bytes</text>
  <rect x="520" y="276" width="64" height="32" rx="4" fill="#0B0F19" stroke="#B49CF5" stroke-width="1.2"/>
  <line x1="552" y1="276" x2="552" y2="308" stroke="#2A3150" stroke-width="1" stroke-dasharray="3 2"/>
  <text x="552" y="297" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14">中</text>
  <text x="552" y="328" text-anchor="middle" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">2 cells</text>

  <!-- Card Emoji -->
  <rect x="642" y="262" width="272" height="78" rx="8" fill="#1E2437" stroke="#2A3150" stroke-width="1"/>
  <text x="660" y="286" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="16" font-weight="700">🚀</text>
  <text x="692" y="286" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">U+1F680</text>
  <text x="660" y="308" fill="#7AA2F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">F0 9F 9A 80</text>
  <text x="660" y="328" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">4 bytes (strlen=4)</text>
  <rect x="818" y="276" width="64" height="32" rx="4" fill="#0B0F19" stroke="#F2C47E" stroke-width="1.2"/>
  <line x1="850" y1="276" x2="850" y2="308" stroke="#2A3150" stroke-width="1" stroke-dasharray="3 2"/>
  <text x="850" y="297" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="14">🚀</text>
  <text x="850" y="328" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">2 cells</text>

  <!-- Panel 3: ANSI Escape Sequence -->
  <rect x="28" y="372" width="904" height="148" rx="10" fill="#0F1422" stroke="#2A3150" stroke-width="1"/>
  <text x="46" y="398" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">3. ANSI escape sequence:  "\x1b[31mHello\x1b[0m\n"</text>

  <!-- Escape start -->
  <rect x="46" y="416" width="218" height="58" rx="8" fill="#1E2437" stroke="#F2C47E" stroke-width="1.5"/>
  <text x="155" y="439" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">1B 5B 33 31 6D</text>
  <text x="155" y="460" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">\x1b[31m</text>
  <text x="155" y="496" text-anchor="middle" fill="#F2C47E" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">ESC instruction: red text</text>

  <!-- Printable text -->
  <rect x="278" y="416" width="170" height="58" rx="8" fill="#1E2437" stroke="#7AA2F7" stroke-width="1.5"/>
  <text x="363" y="439" text-anchor="middle" fill="#F1F5FF" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">48 65 6C 6C 6F</text>
  <text x="363" y="460" text-anchor="middle" fill="#7AA2F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">Hello</text>
  <text x="363" y="496" text-anchor="middle" fill="#7AA2F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">printable bytes</text>

  <!-- Escape reset -->
  <rect x="462" y="416" width="166" height="58" rx="8" fill="#1E2437" stroke="#B49CF5" stroke-width="1.5"/>
  <text x="545" y="439" text-anchor="middle" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">1B 5B 30 6D</text>
  <text x="545" y="460" text-anchor="middle" fill="#D8D9F7" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">\x1b[0m</text>
  <text x="545" y="496" text-anchor="middle" fill="#B49CF5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">ESC instruction: reset</text>

  <line x1="636" y1="445" x2="692" y2="445" stroke="#38BDF8" stroke-width="2" marker-end="url(#arrow-cyan)"/>

  <!-- Rendered result -->
  <rect x="702" y="410" width="212" height="92" rx="8" fill="#0B0F19" stroke="#2A3150" stroke-width="1.5"/>
  <text x="718" y="432" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">terminal screen:</text>
  <text x="718" y="464" fill="#F27A9B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="20" font-weight="700">Hello</text>
  <text x="718" y="488" fill="#8C93BA" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10">interpreted, never drawn raw</text>
</svg>
```

- [ ] Step 2: Run `python3 -c "import xml.etree.ElementTree as ET; r = ET.parse('public/images/notes/terminal/byte-stream-and-escape.svg').getroot(); assert r.attrib['width']=='960' and r.attrib['height']=='540' and r.attrib['viewBox']=='0 0 960 540'" && rsvg-convert public/images/notes/terminal/byte-stream-and-escape.svg -o /tmp/check-byte-stream-and-escape.png && test -s /tmp/check-byte-stream-and-escape.png`
- [ ] Step 3: Commit `public/images/notes/terminal/byte-stream-and-escape.svg` with message `docs(terminal): add byte-stream-and-escape diagram`.

### Task 5: Embed all four diagrams in Part 1 and verify build → verify: npm test, npm run build, npm run size, and dist asset presence check all exit 0

**Blocked by:** Task 1, Task 2, Task 3, Task 4

**Files:**
- Modify: `src/content/notes/terminal/part-1-what-exactly-is-a-terminal.md:78-85`
- Modify: `src/content/notes/terminal/part-1-what-exactly-is-a-terminal.md:174-180`
- Modify: `src/content/notes/terminal/part-1-what-exactly-is-a-terminal.md:316-322`
- Modify: `src/content/notes/terminal/part-1-what-exactly-is-a-terminal.md:528-534`

- [ ] Step 1: In `src/content/notes/terminal/part-1-what-exactly-is-a-terminal.md`, replace line 82 (`<img width="148" height="150" alt="terminal-termina-emulator-shell" src="https://github.com/user-attachments/assets/48a3fe71-03b9-40c2-84d2-649318fb0526" />`) with:

```html
<img width="960" height="390" alt="How a terminal emulator, terminal interface (/dev/pts/3), and shell or TUI application pass commands and rendered output back and forth." src="/images/notes/terminal/terminal-emulator-shell.svg" loading="lazy" decoding="async" />
```

- [ ] Step 2: After line 176 (`This demonstrates one of the fundamental concepts of terminal programming: we can communicate with a terminal by writing bytes to its device.`), add a blank line and:

```html
<img width="960" height="470" alt="Bidirectional pseudoterminal byte flow across Terminal 1, PTY Master, the OS kernel line discipline, PTY Slave (/dev/pts/3), and the shell, plus a second terminal writing directly to /dev/pts/3." src="/images/notes/terminal/tty-pty-flow.svg" loading="lazy" decoding="async" />
```

- [ ] Step 3: After line 318 (`This flexibility is one of the fundamental design principles of Unix.`), add a blank line and:

```html
<img width="960" height="490" alt="Standard file descriptors 0 (stdin), 1 (stdout), and 2 (stderr) wired to a terminal (isatty 1), redirected to output.txt (isatty 0), and connected across a kernel pipe between echo and cat." src="/images/notes/terminal/standard-streams.svg" loading="lazy" decoding="async" />
```

- [ ] Step 4: After line 530 (`This is the foundation of modern terminal UI programming.`), add a blank line and:

```html
<img width="960" height="540" alt="Three ways a terminal interprets raw bytes: ASCII text with carriage return overwriting Hello with World, UTF-8 byte counts compared to screen cell widths for A, CJK, and rocket emoji, and ANSI escape bytes turning Hello red." src="/images/notes/terminal/byte-stream-and-escape.svg" loading="lazy" decoding="async" />
```

- [ ] Step 5: Run `npm test && npm run build && npm run size`
- [ ] Step 6: Run `python3 -c "import pathlib, re; md = pathlib.Path('src/content/notes/terminal/part-1-what-exactly-is-a-terminal.md').read_text(); srcs = re.findall(r'src=\"(/images/notes/terminal/[^\"]+\.svg)\"', md); assert len(srcs) >= 4 and all((pathlib.Path('dist') / s.lstrip('/')).is_file() for s in srcs)"`
- [ ] Step 7: Commit `src/content/notes/terminal/part-1-what-exactly-is-a-terminal.md` with message `docs(terminal): embed part-1 SVG illustrations`.
