# Store Submission Guide

## Before you submit

1. Update `apps/mobile/app.json` with final app name, bundle IDs, and icons
2. Run `eas init` in `apps/mobile` to get a real EAS project ID (replace placeholder in `app.json`)
3. Prepare privacy policy URL (required by both stores)
4. Client must have active developer accounts

## Android (Google Play)

```bash
cd apps/mobile
npx eas-cli build --platform android --profile production
npx eas-cli submit --platform android --profile production
```

Checklist:
- App icon 512×512 PNG
- Feature graphic 1024×500
- Phone screenshots (min 2)
- Short + full description (Arabic + English)
- Privacy policy URL
- Content rating questionnaire
- Target API level meets Play requirements

## iOS (App Store)

```bash
cd apps/mobile
npx eas-cli build --platform ios --profile production
npx eas-cli submit --platform ios --profile production
```

Checklist:
- App icon 1024×1024 (no alpha)
- Screenshots per device class (6.7", 6.5", etc.)
- Privacy policy URL
- App Store description (Arabic + English)
- Export compliance / encryption questionnaire
- TestFlight beta review (optional before public release)

## Environment for production mobile

Set in EAS secrets or `eas.json` env:

- `EXPO_PUBLIC_API_HOST` — production API hostname
- `EXPO_PUBLIC_API_PORT` — usually `443` if behind HTTPS proxy, or `80`

## Web admin deployment

Deploy `apps/web` to VPS alongside API. Set:

```
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
```

## API deployment

Set production `.env`:

```
MONGODB_URI=mongodb://...
JWT_SECRET=<strong-random-secret>
PUBLIC_API_URL=https://api.yourdomain.com
S3_ENDPOINT=...
S3_BUCKET=...
S3_ACCESS_KEY=...
S3_SECRET_KEY=...
```

Run with `npm run start --workspace=apps/api` or PM2/systemd.
