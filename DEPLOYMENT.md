# Hosting plan: VPS now → dedicated server later

The app is built for this two-phase rollout. **Phase 1 (now)** runs everything on a VPS. **Phase 2 (later)** moves to a dedicated server without changing the mobile app, as long as you keep the same API domain.

---

## Phase 1 — VPS (current)

### What runs on the VPS

| Component | Where |
|-----------|--------|
| API (Express) | VPS — port 4000 behind Nginx |
| Admin/broker web (Next.js) | Same VPS — port 3000 behind Nginx |
| Product videos | **VPS disk** — `UPLOAD_DIR` (no S3 required yet) |
| MongoDB | **MongoDB Atlas** (recommended) or MongoDB on the same VPS |
| Mobile app | Talks to `https://api.yourdomain.com` (not hosted on VPS) |

### Recommended VPS size (starting point)

- **2 vCPU**, **4 GB RAM**, **80 GB+ SSD** (more disk if many videos)
- Ubuntu 22.04 or 24.04
- Providers: Hetzner, DigitalOcean, OVH, Contabo, etc.

### Domain (required)

Point DNS to the VPS IP:

- `api.yourdomain.com` → API + video files (`/uploads`)
- `admin.yourdomain.com` → web dashboard (optional)

Use **Let's Encrypt** for HTTPS. Do not ship the store app with a raw IP address.

### Phase 1 environment

Copy the VPS template:

```bash
cp .env.vps.example .env
nano .env
```

Key settings for VPS-only hosting:

```bash
NODE_ENV=production
PUBLIC_API_URL=https://api.yourdomain.com
UPLOAD_DIR=/var/www/product-reels/uploads
# Leave all S3_* empty — videos stay on VPS disk for now
```

Full setup steps are in the rest of this file (`DEPLOYMENT.md`).

### Phase 1 checklist

- [ ] VPS provisioned
- [ ] Domain A records → VPS IP
- [ ] `.env` from `.env.vps.example`
- [ ] `npm install` → `npm run seed` → change admin password
- [ ] `npm run build:web` → `pm2 start deploy/ecosystem.config.cjs`
- [ ] Nginx + Certbot (`deploy/nginx-api.conf.example`, `deploy/nginx-web.conf.example`)
- [ ] `curl https://api.yourdomain.com/health` → `{"ok":true,"storage":"local"}`
- [ ] Update `apps/mobile/eas.json` → real `EXPO_PUBLIC_API_URL`
- [ ] Store builds: `npm run mobile:build:android` / `mobile:build:ios`

### Backups on VPS (important)

Back up regularly:

1. **MongoDB** — Atlas backups, or `mongodump` if Mongo runs on VPS
2. **`UPLOAD_DIR`** — all product videos, e.g. `tar -czf uploads-backup.tar.gz /var/www/product-reels/uploads`
3. **`.env`** — store securely (not in git)

---

## Phase 2 — Dedicated server (later)

When traffic or video storage outgrows the VPS, move to a **dedicated server** (or a larger VPS). The app stack stays the same: Node, Nginx, PM2, MongoDB Atlas.

### What changes

| Item | Action |
|------|--------|
| API domain | **Keep `api.yourdomain.com`** — only change DNS A record to the new server IP |
| Mobile app | **No update** if the domain stays the same |
| Videos | `rsync` or copy `UPLOAD_DIR` to the new machine |
| MongoDB | No change if you already use Atlas |
| S3 / CDN | **Optional** — add when disk fills up or you want CDN (see below) |

### Migration steps (zero app downtime goal)

1. Set up the new server (Node 20+, Nginx, PM2) — same as Phase 1
2. Clone repo, copy `.env`, run `npm install` and `npm run build:web`
3. Copy uploads: `rsync -avz old-server:/var/www/product-reels/uploads/ /var/www/product-reels/uploads/`
4. Start PM2 on the new server and verify `/health` locally
5. Lower DNS TTL beforehand (e.g. 300s), then point `api.yourdomain.com` to the new IP
6. Enable SSL on the new server with Certbot
7. Stop PM2 on the old VPS after traffic moves

Detailed commands: `deploy/MIGRATE-TO-DEDICATED-SERVER.md`

### When to add S3 / Cloudflare R2 (optional, any phase)

Add object storage when:

- VPS/dedicated disk is filling up
- You want a CDN for faster video delivery
- You run multiple API servers

Set `S3_*` and `S3_PUBLIC_URL` in `.env`. New uploads go to S3; migrate old files from `UPLOAD_DIR` over time.

---

## Cost overview (client)

| Item | Phase 1 (VPS) | Phase 2 (dedicated) |
|------|----------------|---------------------|
| VPS / server | ~$10–40/month | ~$50–150+/month |
| Domain | ~$10–15/year | same |
| MongoDB Atlas | free tier or ~$9+/month | same |
| Google Play | $25 one-time | — |
| Apple Developer | $99/year | — |
| S3 / R2 | optional | optional |

Development fee does not include hosting — client pays providers directly (per contract).

---

## Quick reference

| File | Purpose |
|------|---------|
| `.env.vps.example` | Phase 1 — VPS + local disk videos |
| `.env.production.example` | Full template including optional S3 |
| `deploy/ecosystem.config.cjs` | PM2 for API + web |
| `deploy/nginx-api.conf.example` | API + uploads proxy |
| `deploy/nginx-web.conf.example` | Admin dashboard proxy |
| `deploy/MIGRATE-TO-DEDICATED-SERVER.md` | VPS → dedicated migration |

---

## VPS setup (step by step)

1. Point DNS A records to your VPS IP:
   - `api.yourdomain.com`
   - `admin.yourdomain.com` (optional web dashboard)
2. Clone the repo on the VPS:
   ```bash
   git clone <repo-url> /var/www/product-reels
   cd /var/www/product-reels
   npm install
   ```
3. Create env from the VPS template:
   ```bash
   cp .env.vps.example .env
   nano .env
   ```
4. Seed once (then change admin password in the app):
   ```bash
   npm run seed
   ```
5. Build the web dashboard:
   ```bash
   npm run build --workspace=apps/web
   ```
6. Start API + web with PM2:
   ```bash
   pm2 start deploy/ecosystem.config.cjs
   pm2 save
   pm2 startup
   ```
7. Nginx + SSL:
   - Copy `deploy/nginx-api.conf.example` and `deploy/nginx-web.conf.example`
   - Edit `server_name` to your domain
   ```bash
   sudo certbot --nginx -d api.yourdomain.com -d admin.yourdomain.com
   ```
8. Verify: `curl https://api.yourdomain.com/health` → `{"ok":true,"storage":"local"}`

Video uploads allow up to **100 MB**. Nginx uses **600s** timeouts (see `deploy/nginx-api.conf.example`).

## Mobile production builds

Update `apps/mobile/eas.json`:

```json
"EXPO_PUBLIC_API_URL": "https://api.yourdomain.com"
```

```powershell
npm run mobile:build:android   # Google Play AAB
npm run mobile:build:ios       # App Store IPA
npm run mobile:apk             # internal Android APK test
```

## Store checklist

- Google Play Developer account
- Apple Developer account
- App icon and screenshots
- Privacy policy URL
- Production API live over HTTPS on VPS
- Admin seed password changed

