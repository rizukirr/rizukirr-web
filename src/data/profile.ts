import type { ShippedItem } from "./types"

export const profile = {
  name: "rizki rakasiwi",
  role: "senior Android engineer",
  summary: "Seven years of Kotlin and Compose for banking, insurance and gaming apps. After hours: C, Rust and CUDA, all of it open source.",
  location: "Bekasi, Indonesia",
  email: "rizkirakasiwi09@gmail.com",
  github: "https://github.com/rizukirr",
  linkedin: "https://www.linkedin.com/in/rizki-rakasiwi-87029118a",
  experience: [
    { when: "2022-now", text: "Senior Mobile Engineer, PT Ako Media Asia (SALT). Built NOW by BCA Life from scratch, and revamped the Dunia Games by Telkom UI while migrating it from XML to Jetpack Compose. Security, profiling, CI/CD, mentoring." },
    { when: "2021-2022", text: "Full-Stack Android Developer, WTDI. Android clients plus the team's backend APIs." },
    { when: "2019-2021", text: "Android Developer, freelance. Apps shipped end to end to the Play Store." },
  ],
  expertise: {
    android: [
      ["Kotlin, Jetpack Compose", "7 years in production"],
      ["Android SDK, app architecture", "architecture lead at SALT"],
      ["Mobile security, OWASP Top 10", "certified 2025"],
      ["JNI and native libraries", "audx-android"],
      ["Profiling and benchmarking", "runtime and memory"],
      ["CI/CD, code review", "SALT, mentoring juniors"],
      ["Flutter, Kotlin Multiplatform", "jdart, audx-kmp"],
    ],
    systems: [
      ["C (C11, C23)", "numc, libterm, arena"],
      ["SIMD: AVX2, AVX-512, NEON", "numc, audx"],
      ["Rust", "apic, Freyja"],
      ["CUDA", "CUDASAI"],
      ["x86_64 assembly", "asm_x86_64"],
      ["Linux, shell, Hyprland", "hyprsimple"],
      ["AI agent tooling", "vibekit, no-vibe"],
    ],
  },
} as const

export const shipped: ShippedItem[] = [
  { kind: "work", name: "NOW by BCA Life", side: "android", note: "work at SALT",
    text: "The BCA Life insurance app for customers. I built it from scratch, from the first commit to its release on Google Play.",
    proof: ["built from scratch"], store: "https://play.google.com/store/apps/details?id=com.bcalife.now" },
  { kind: "work", name: "Dunia Games", side: "android", note: "work at SALT",
    text: "Telkom's gaming app. I worked on its UI revamp and migrated legacy XML screens to Jetpack Compose.",
    proof: ["UI revamp", "XML to Jetpack Compose"], store: "https://play.google.com/store/apps/details?id=id.co.duniagames" },
  { kind: "oss", name: "audx-android", repo: "rizukirr/audx-android", side: "android",
    text: "An Android library that removes background noise from voice in real time, for calls and voice recording.",
    extra: ["on JitPack"], getLabel: "gradle", get: 'implementation("com.github.rizukirr.audx-android:audx:{tag}")' },
  { kind: "oss", name: "muslimtify", repo: "muslimtify-org/muslimtify", side: "systems",
    text: "A prayer-time notifier for Windows and Linux, with its own website and installers.",
    getLabel: "$", get: "winget install muslimtify    yay -S muslimtify" },
  { kind: "oss", name: "apic", repo: "rizukirr/apic", side: "systems",
    text: "A tool for designing and reviewing API contracts inside a Git repo, as a command line tool and a desktop app.",
    getLabel: "$", get: "brew install rizukirr/tap/apic    winget install rizukirr.apic" },
  { kind: "oss", name: "no-vibe", repo: "rizukirr/no-vibe", side: "ai",
    text: "A plugin that turns an AI coding assistant into a tutor that teaches you instead of writing the code.",
    getLabel: "claude code", get: "/plugin install no-vibe@no-vibe" },
]
