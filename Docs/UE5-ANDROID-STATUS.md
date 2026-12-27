# UE5 Android build status
- Engine target: Unreal Engine 5.4 project format.
- Android target: ARM64, landscape, minimum SDK 26, target SDK 34.
- This repository currently has no Unreal Engine installation, Android toolchain integration for Unreal, or configured UE build runner.
- Therefore an Unreal APK cannot honestly be reported as built from this environment yet.
- The existing Three.js/Capacitor APK workflow is not an Unreal build and must not be reused as if it were one.
- Required next: connect a licensed Unreal Engine 5.4 build environment (local workstation or self-hosted runner), install matching Android SDK/NDK, import validated map/character assets, then package and verify the APK.