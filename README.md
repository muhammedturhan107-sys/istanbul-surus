# İSTANBUL CITY — PUYNA ENGINE

A mobile-first, third-person 3D Istanbul exploration game prototype built with Three.js, Vite and Capacitor.

## Current playable slice
- Third-person character movement (WASD / touch joystick)
- Procedurally modelled Istanbul-inspired streets and landmarks: Galata Tower, Hagia Sophia, Maiden's Tower, Bosphorus bridge, ferry and Balat-style houses
- Enterable Balat-inspired interior room
- Day clock, district HUD, minimap, pause menu and local save
- Scalable rendering settings for mobile hardware

## Run in browser
```sh
npm install
npm run dev
```

## Android APK
GitHub Actions builds a debug APK on pushes to `feature/puyna-istanbul-city`.
Open the repository's Actions tab, select the latest **Build Android APK** run, then download the `istanbul-city-debug-apk` artifact.

For a local Android build:
```sh
npm install
npm run build
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
```

## Important scope notes
This is the first playable vertical slice, not a complete 1:1 reconstruction of Istanbul. The current city block and landmark geometry are original procedural approximations. Expanding to the complete district/street network requires importing and validating open geographic data, then streaming the world in chunks. Private TV-series interiors must be recreated as original, inspired environments or replaced with publicly accessible locations.

## Attribution
Three.js and Capacitor are third-party open-source projects. The current scene uses original procedural geometry and does not bundle third-party map tiles.
