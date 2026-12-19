# Native packaging proposal · no installation

Use an isolated mobile/ directory. Proposed tested-against-documentation baseline is Capacitor 8, Node 22, Android Studio 2025.2.1 or later and Xcode 26 or later on a compatible Mac. Pins below exist in the npm registry. Native builds still need verification. Recheck platform submission requirements and patches before release.

## Local preparation from the repository root

After approval for implementation run in a clean working tree with Node installed.

```sh
mkdir -p mobile/www
cp index.html sim-core.js mobile/www/
cp -R game slice mobile/www/
cd mobile
npm init -y
npm install --save-exact @capacitor/core@8.7.1 @capacitor/android@8.7.1 @capacitor/ios@8.7.1 @capacitor/app@8.1.2
npm install --save-dev --save-exact @capacitor/cli@8.7.1 @capacitor/assets@1.0.14
npx cap init Ascension com.mdet118.ascension --web-dir www
npx cap add android
```

The identifier is PROPOSED. Confirm ownership before generating projects. Keep package.json, package-lock.json, capacitor.config.*, android/ and ios/ in mobile/. Regenerate www/ from clean inputs each build. Strip the classic fallback link and development galleries from staged files only. Preserve the game/index.html#choose path and sibling slice/ assets. No server.url or remote code. Bundle the App plugin via a local build step before using its JS API. Keep signing keys outside Git.

## Artwork and runtime

Put original PNGs in mobile/assets/ as icon-only.png, icon-foreground.png, icon-background.png (1024 square) and splash.png plus splash-dark.png (2732 square). Keep the crest inside the adaptive mask. Run npx capacitor-assets generate --android after project creation, then npx cap sync android and npx cap open android. Use Android Studio SDK Manager for the generated compile SDK and its platform tools. Build debug first, inspect logcat and install by USB. Owner creates and backs up a release signing key and builds a signed AAB locally.

On the owner's Mac install Xcode, select the development team and configure automatic signing. From mobile/ run npx cap add ios once, npx capacitor-assets generate --ios, npx cap sync ios and npx cap open ios. Verify the app target and provisioning, run on device, then Archive and validate through Organizer. Sync again after every web or plugin change.

Keep viewport-fit=cover. Pad controls on all sides with max(12px, env(safe-area-inset-*, 0px)) using concrete top, right, bottom and left names. Check Android edge-to-edge system bars and cutouts. Handle App.addListener('backButton', ...) on Android to dismiss the top panel, exit city, then offer save and exit. Never discard a battle. On pause save only at safe boundaries. Test first launch in airplane mode, relaunch after termination, orientation, audio unlock, save upgrade and offline resume. Bundled www is the native offline source. Disable web service workers on native.

NEEDS OWNER OK for any purchase, Mac rental, Apple Developer Program or Google Play registration. No accounts, uploads or payments here.

Sources: [support matrix](https://capacitorjs.com/docs/main/reference/support-policy), [install](https://capacitorjs.com/docs/getting-started), [art](https://capacitorjs.com/docs/v8/guides/splash-screens-and-icons), [App](https://capacitorjs.com/docs/v8/apis/app), [system bars](https://capacitorjs.com/docs/v8/apis/system-bars).
