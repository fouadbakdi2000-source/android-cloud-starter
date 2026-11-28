# Verified Assets Catalog

This document lists the direct links to assets and libraries that have been verified to work in previous experiments with this template.

## 3D Libraries (CDN / npm)

| Library | Version | CDN / Install Command | Notes |
|---------|---------|----------------------|-------|
| **three** | `r169` | `https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.min.js` | Stable WebGL 2D/3D library |
| **@pixiv/three-vrm** | `3.4.0` | `npm i @pixiv/three-vrm@3.4.0` | VRM 1.0 loader for Three.js |

### VRM Models with Real Physics (`VRMC_springBone` > 0)

| Model | Source | File | License | Spring Bones |
|-------|--------|------|---------|--------------|
| **Model 18** | `ayyappanallamothu4/vrm-premium-models` | `18.vrm` | Check repo | ✅ Yes |
| **Model 19** | `ayyappanallamothu4/vrm-premium-models` | `19.vrm` | Check repo | ✅ Yes |
| **VIVIAN** | `sp2772/VIVIAN_VRM` | `VIVIAN.vrm` | Check repo | ✅ Yes |

> **Usage**: Load via `GLTFLoader` + `VRMLoaderPlugin` from `@pixiv/three-vrm`. Spring bones activate automatically when `VRMC_springBone` extension is present.

## Audio Assets (CC-BY / CC0)

| Pack | Source | License | Contents |
|------|--------|---------|----------|
| **Oculus Audio Pack 01** | `facebookincubator/Meta-open-sound` | CC-BY 4.0 | Spatial audio samples, ambisonics, HRTF test files |

> **Direct Download**: https://github.com/facebookincubator/Meta-open-sound/releases/tag/v1.0

## Android Dependencies (Gradle)

```kotlin
// Verified working versions
implementation("androidx.webkit:webkit:1.12.1")
implementation("androidx.core:core-ktx:1.13.1")
```

## CI/CD Environment (GitHub Actions)

| Tool | Version | Source |
|------|---------|--------|
| JDK | Temurin 17 | `actions/setup-java@v4` |
| Gradle | 8.7 | `gradle/actions/setup-gradle@v4` |
| Node.js | 20 LTS | `actions/setup-node@v4` |
| Playwright | Latest | `npx playwright install --with-deps chromium` |
| Android SDK | Pre-installed | `ubuntu-latest` runner |

---

*Last verified: 2026-11-28*
*Template: `android-cloud-starter`*
