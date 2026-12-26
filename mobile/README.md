# The phone apps

The same game, packed as an app with Capacitor 9. The game itself stays in `game/`; nothing is copied into Git.

- `make-www.mjs` gathers the game into `www/` (without galleries, the owner's page and the offline worker) and puts `native.js` into its pages.
- `native.js` (in the app `window.InApp` exists): the back button of Android, and a copy of the kingdom through the share sheet.
- `android/`, `ios/`: the two projects. App name, number and id: `capacitor.config.json`, `android/app/build.gradle`, `ios/App/App.xcodeproj`. **The id `com.mdet118.ascension` can never change once an app was uploaded to a store.** It has to be decided with the owner before the first upload.
- `icons.py` draws all icons and first pictures from `game/app/`.
- `walk.js`, `android-walk.sh`, `ios-walk.sh`: a robot that plays through the screens on an emulator and a simulator. The workflow `apps` runs it and keeps pictures, the log and `Ascension-test.apk`.

Build by hand (Node 24): `npm ci && npm run sync`, then `cd android && ./gradlew assembleDebug` (Java 21, Android SDK), or open `ios/App/App.xcodeproj` on a Mac.

## Before the stores

1. The owner's accounts, and then signing: an upload key for Android, a team and a distribution certificate for the iPhone. Keys never go into Git; `.gitignore` keeps the usual ones out.
2. In Xcode turn on In-App Purchase for the target.
3. The store keys in `game/till.js`, and everything in `docs/redesign/store/crowns.md`.
4. Privacy text, the forms of both stores, pictures, age rating: `docs/redesign/store/checklist.md`.
5. A real iPhone and a real Android phone. An emulator says nothing about speed, heat, sound or touch.

An update of the game reaches the website at once, but the apps only through a new version in the stores.
