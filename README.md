# NEXUS — Carpathian Outpost

A mobile-first React + TypeScript + Three.js tactical FPS prototype with a procedural
low-poly environment. Includes a cloud workflow for building a debug Android APK without
needing a PC.

## Build the Android APK from your phone

Follow **[BUILD-ON-ANDROID-PHONE.md](BUILD-ON-ANDROID-PHONE.md)**. The included GitHub
Actions workflow compiles the APK in the cloud and makes it available as a downloadable
workflow artifact.

## Run as a web project

Requires Node.js 20 or newer:
```bash
npm install
npm run dev
```

## Build web assets
```bash
npm run build
```

## Project notes

See **[FEATURE-STATUS.md](FEATURE-STATUS.md)** for what is implemented and what remains
incomplete. This is not yet a finished commercial multiplayer game. Online services,
secure accounts, server-side progression, production art/audio, full vehicle physics and
comprehensive testing still need development.

The project uses procedural geometry and source code, so its ZIP is much smaller than a
typical installed game. The APK produced by Android's build system will be larger because
it includes the Android application wrapper and runtime. The archive is intentionally not
padded with fake data just to reach an arbitrary file size.
