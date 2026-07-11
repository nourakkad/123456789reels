# Android APK Build

Internal APK testing uses EAS. For Google Play / App Store production, see `DEPLOYMENT.md`.

## Build commands

From the repository root:

```powershell
npm run mobile:apk:login
npm run mobile:apk
```

## Local API host

The `preview` profile in `apps/mobile/eas.json` embeds your LAN IP for testing.
Update it if your PC Wi-Fi IP changes.

## Production store builds

Set your real API domain in `apps/mobile/eas.json`:

```json
"EXPO_PUBLIC_API_URL": "https://api.yourdomain.com"
```

Then run:

```powershell
npm run mobile:build:android
npm run mobile:build:ios
```