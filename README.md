Markdown
# MeTube (CleanTube)

A lightweight, distraction-free Android YouTube client built with **Expo** and **React Native WebView**. MeTube locks the browser experience to YouTube and injects custom JavaScript at runtime to strip out **YouTube Shorts**, helping you watch intentional long-form videos without falling into short-form doomscrolling loops.

## Features
- **No ads:** Zero ads while watching content
- **Zero YouTube Shorts:** Injects custom DOM-filtering JavaScript into the WebView to hide Shorts shelves, navigation tabs, and `/shorts/` feeds.
- **Dedicated YouTube Environment:** Launches directly into mobile YouTube without external browser clutter or distracting tabs.
- **Lightweight & Native-Feeling:** Built on Expo Router and `react-native-webview` for smooth Android playback and hardware back-button navigation.
- **No Account Lock-In:** Works directly with standard YouTube web sessions.

## Tech Stack

- **Framework:** Expo (SDK / Expo Router) with TypeScript
- **Core Engine:** `react-native-webview` with custom injected JavaScript
- **Build Pipeline:** Expo Application Services (EAS Build) for Android APK generation

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (LTS)
- Expo CLI / EAS CLI (`npm install -g eas-cli`)
- Android device or emulator

### Local Development

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/0mn1scient-bash/metube.git](https://github.com/0mn1scient-bash/metube.git)
   cd metube
Install dependencies:

Bash
npm install
Start the Expo development server:

Bash
npx expo start
Press a to launch on a connected Android emulator/device, or scan the QR code using Expo Go / a development build.

Building the Android APK
To generate an installable Android .apk via EAS Build:

Bash
eas build --platform android --profile preview
How It Works
Instead of relying on third-party APIs that frequently break or hit rate limits, MeTube wraps m.youtube.com inside a controlled WebView container and injects a custom JavaScript payload (injectedJavaScript). The script observes DOM mutations on YouTube's single-page navigation and removes Shorts elements and redirects before they clutter your feed.

Project Structure
Plaintext
metube/
├── assets/          # App icons and splash screen assets
├── src/
│   └── app/         # Expo Router screens and WebView container
├── app.json         # Expo app configuration
├── eas.json         # EAS Build profiles (APK / production)
└── package.json     # Dependencies and scripts
Disclaimer
This is an independent open-source project built for personal focus and productivity. It is not affiliated with, endorsed by, or connected to YouTube or Google LLC.

License
Licensed under the terms included in the LICENSE file.
