# AgriBridge Android demo

Native Kotlin Android companion for the Agribridge farmer–transporter journey. It has no server dependency: the home screen starts in Farmer view, the primary action requests a ride, and the top-right control switches to the Transporter’s nearby-run view.

The canvas implementation deliberately avoids a UI dependency for the hackathon demo, keeping the app small and offline-capable. It uses the same paper, crop-green, yellow, and folk-mark direction as the web workspace.

## Build

Open `apps/android` in Android Studio, select an Android 35 emulator/device, then run the `app` configuration. The project requires JDK 21 and Android SDK 35. `local.properties` is intentionally ignored because it is machine-specific.
