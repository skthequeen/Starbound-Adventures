# Starbound Adventures

An original, colourful 2D side-scrolling platform adventure.

## Play
The game source is in `www/index.html`. It supports keyboard controls on desktop and touch controls on landscape mobile screens.

## Android build
The GitHub Actions workflow builds a debug APK on every push to `main`, or on demand through **Actions → Android APK → Run workflow**. Download the resulting APK from the workflow run's Artifacts section.

## Local Android project
This repository uses Capacitor 6. Run `npm install`, `npx cap add android`, and `npx cap sync android`, then open the generated `android` folder in Android Studio.

The workflow produces a debug APK. A signed release APK/AAB for Google Play requires a release keystore and signing configuration.

Build workflow: Android SDK packages are pinned explicitly in CI so the runner does not request the retired legacy `tools` package.

The CI job now installs the Android platform and build-tools packages explicitly.
