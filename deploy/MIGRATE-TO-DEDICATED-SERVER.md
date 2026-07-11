# Migrate from VPS to a dedicated server

Use this when you outgrow the VPS. If you **keep the same domain** (`api.yourdomain.com`), the mobile apps in the stores do **not** need a new build.

## Before migration

1. Note current VPS IP and new server IP.
2. Lower DNS TTL for `api.yourdomain.com` and `admin.yourdomain.com` to **300 seconds** (5 min) one day ahead.
3. Back up MongoDB (Atlas snapshot or `mongodump`) and uploads:
   ```bash
   sudo tar -czf uploads-backup-$(date +%F).tar.gz /var/www/product-reels/uploads
   ```

## On the new dedicated server

```bash
# 1. Base packages
sudo apt update && sudo apt install -y nginx certbot python3-certbot-nginx git

# 2. Node.js 20 (via NodeSource or nvm)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# 3. PM2
sudo npm install -g pm2

# 4. App
sudo mkdir -p /var/www/product-reels/uploads
sudo chown -R $USER:$USER /var/www/product-reels
git clone <repo-url> /var/www/product-reels
cd /var/www/product-reels
cp .env.vps.example .env
nano .env   # paste values from old VPS .env, update paths if needed

npm install
npm run build --workspace=apps/web
```

## Copy videos from old VPS

From the **new server**:

```bash
rsync -avz --progress OLD_VPS_USER@OLD_VPS_IP:/var/www/product-reels/uploads/ /var/www/product-reels/uploads/
```

Or download the tarball from the old VPS and extract on the new machine.

## Start services

```bash
cd /var/www/product-reels
pm2 start deploy/ecosystem.config.cjs
pm2 save
pm2 startup

# Nginx
sudo cp deploy/nginx-api.conf.example /etc/nginx/sites-available/product-reels-api
sudo cp deploy/nginx-web.conf.example /etc/nginx/sites-available/product-reels-web
# Edit server_name lines to your real domain, then:
sudo ln -sf /etc/nginx/sites-available/product-reels-api /etc/nginx/sites-enabled/
sudo ln -sf /etc/nginx/sites-available/product-reels-web /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

Test **before** DNS switch (replace NEW_IP):

```bash
curl -H "Host: api.yourdomain.com" http://NEW_IP/health
```

## Switch DNS

1. Update A records: `api.yourdomain.com` and `admin.yourdomain.com` → **new server IP**
2. Wait for TTL (5–30 min)
3. On new server:
   ```bash
   sudo certbot --nginx -d api.yourdomain.com -d admin.yourdomain.com
   ```
4. Verify:
   ```bash
   curl https://api.yourdomain.com/health
   ```
5. Stop app on old VPS:
   ```bash
   pm2 stop all
   ```

## Optional: add S3/R2 on the dedicated server

1. Create bucket (Cloudflare R2, AWS S3, etc.)
2. Add `S3_*` and `S3_PUBLIC_URL` to `.env`
3. Restart API: `pm2 restart product-reels-api`
4. New uploads use S3; migrate old files from `UPLOAD_DIR` when convenient

## If you change the API domain (avoid if possible)

You must update:

- `.env` → `PUBLIC_API_URL`, `CORS_ORIGIN`
- `apps/mobile/eas.json` → `EXPO_PUBLIC_API_URL`
- Rebuild and resubmit mobile apps to stores

Keeping the same domain avoids this entirely.
