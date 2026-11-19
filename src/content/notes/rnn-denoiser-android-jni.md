---
title: Running an RNN denoiser on Android through JNI
date: 2026-11-12
tag: mobile
summary: "Wiring RNNoise into an Android library: the JNI boundary, SIMD builds per ABI, and an audio thread that never allocates."
draft: true
---

audx-android wraps RNNoise, a small recurrent network that removes background noise from speech. The network is C and the app is Kotlin. This post walks through the boundary between them, and what it takes to keep it fast on a phone.

## Why native

A 10 ms frame at 48 kHz is 480 samples. The model has to finish well inside that window on a mid-range phone, every frame, for the whole call. So the network runs in C, and Kotlin only hands it `ShortArray` buffers.

```kotlin
val audx = Audx.Builder()
    .inputRate(16000)
    .resampleQuality(Audx.AUDX_RESAMPLER_QUALITY_VOIP)
    .build()

audx.process(audioData, outputBuffer) { vadProbability ->
    if (vadProbability > 0.5f) onVoice()
}
```

> Rule of thumb: never allocate on the audio thread. Allocate the output buffer once and reuse it for every frame.

## The JNI boundary

Every call across JNI has a fixed cost, so audx crosses it once per buffer, not once per sample. The native side pins the array, runs the frames, and returns a voice probability between 0 and 1.
