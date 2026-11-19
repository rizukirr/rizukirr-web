export const profile = {
  name: "rizki rakasiwi",
  role: "senior Android engineer",
  summary: "Seven years of Kotlin and Compose for banking, insurance and gaming apps. After hours: C, Rust and CUDA, all of it open source.",
  location: "Bekasi, Indonesia",
  email: "rizkirakasiwi09@gmail.com",
  github: "https://github.com/rizukirr",
  linkedin: "https://www.linkedin.com/in/rizki-rakasiwi-87029118a",
  experience: [
    { when: "2022-now", text: "Senior Mobile Engineer, PT Ako Media Asia (SALT). Architecture lead for banking and insurance apps, including Now by BCAlife and Dunia Games by Telkom. Security, profiling, CI/CD, mentoring." },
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
