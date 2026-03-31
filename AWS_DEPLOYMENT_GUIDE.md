# StreamVault — AWS Free Tier Deployment Guide

A complete guide to deploying StreamVault on AWS using only free-tier eligible services.

---

## Architecture Overview

```
Users → EC2 t2.micro (Express + React app)
                ↕ S3 API calls
        S3 Bucket (video files + thumbnails)
```

**Free tier limits used:**
- EC2 t2.micro: 750 hrs/month free (12 months)
- S3: 5 GB storage + 15 GB data transfer/month free
- RDS: Not needed — SQLite runs on the EC2 instance

---

## Step 1: Create an S3 Bucket for Media Files

1. Go to [AWS S3 Console](https://s3.console.aws.amazon.com/)
2. Click **Create bucket**
3. Name: `streamvault-media` (must be globally unique — add your name: `streamvault-media-yourname`)
4. Region: `eu-west-1` (Ireland — close to you) or whatever is closest
5. **Uncheck** "Block all public access" → acknowledge the warning
6. Click **Create bucket**

### Make the bucket publicly readable (Bucket Policy — correct method)

AWS disabled the old "Make public via ACL" button in 2021. Use a **bucket policy** instead — this is the current correct approach.

1. Go to your bucket → **Permissions** tab
2. Under **Block public access (bucket settings)** → click **Edit** → **uncheck** "Block all public access" → type `confirm` → **Save changes**
3. Scroll down to **Bucket policy** → click **Edit**
4. Paste this policy (replace `streamvault-media-yourname` with your actual bucket name):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PublicReadGetObject",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::streamvault-media-yourname/*"
    }
  ]
}
```

5. Click **Save changes** — you'll see an orange **Publicly accessible** badge on the bucket

> ⚠️ This makes ALL files in the bucket publicly readable. That's what you want for a streaming service. Never put private data in this bucket.

### Upload media files

1. Click your bucket → **Upload**
2. Upload your `.mp4` video files and `.jpg` thumbnail images
3. No extra steps needed — the bucket policy already makes them public

### Get the S3 URL format

Your file URLs will look like:
```
https://streamvault-media-yourname.s3.eu-west-1.amazonaws.com/mymovie.mp4
https://streamvault-media-yourname.s3.eu-west-1.amazonaws.com/thumbnail.jpg
```

Copy these into the Admin Panel → Video URL / Thumbnail URL fields.

### CORS configuration (required for video playback in the browser)

In S3 → your bucket → **Permissions** tab → scroll to **Cross-origin resource sharing (CORS)** → click **Edit** → paste:

```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedOrigins": ["*"],
    "ExposeHeaders": ["Content-Length", "Content-Range"],
    "MaxAgeSeconds": 3000
  }
]
```

Click **Save changes**. This is required — without it, the browser will block video playback from S3.

---

## Step 2: Launch an EC2 Instance

1. Go to [EC2 Console](https://console.aws.amazon.com/ec2/)
2. Click **Launch instance**
3. **Name**: `streamvault-server`
4. **AMI**: Ubuntu Server 22.04 LTS (free tier eligible)
5. **Instance type**: `t2.micro` (free tier eligible)
6. **Key pair**: Create new → `streamvault-key` → Download `.pem` file
7. **Security group**: Allow inbound:
   - SSH (port 22) from your IP
   - HTTP (port 80) from anywhere
   - Custom TCP (port 5000) from anywhere (for direct access during dev)
8. **Storage**: 8 GB gp2 (default, free tier)
9. Click **Launch instance**

---

## Step 3: Connect to EC2 and Deploy

### Connect via SSH

```bash
# Make key file read-only (required)
chmod 400 streamvault-key.pem

# Connect (replace with your EC2 public IP)
ssh -i streamvault-key.pem ubuntu@YOUR_EC2_PUBLIC_IP
```

### Install Node.js on EC2

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Verify
node --version  # should be v20.x.x
npm --version
```

### Deploy the app

```bash
# Install git
sudo apt install -y git

# Clone or upload your project
# Option A: git clone (if you push to GitHub)
git clone https://github.com/YOURUSERNAME/streamvault.git
cd streamvault

# Option B: scp from your machine (run on YOUR local machine, not EC2)
# scp -i streamvault-key.pem -r ./streamvault ubuntu@YOUR_EC2_IP:~/

# Install dependencies
cd streamvault
npm install

# Build the app
npm run build

# Set environment variables
export SESSION_SECRET="change-this-to-a-random-string-in-production"
export NODE_ENV=production
export PORT=5000
```

### Run with PM2 (keeps app running after SSH disconnect)

```bash
# Install PM2 globally
sudo npm install -g pm2

# Start the app
pm2 start dist/index.cjs --name streamvault

# Make it restart on reboot
pm2 startup
pm2 save

# Check status
pm2 status
pm2 logs streamvault
```

---

## Step 4: Set Up Nginx as Reverse Proxy (Port 80)

By default the app runs on port 5000. Nginx proxies port 80 → 5000 so users can access via `http://your-ip` without the port.

```bash
# Install nginx
sudo apt install -y nginx

# Create nginx config
sudo nano /etc/nginx/sites-available/streamvault
```

Paste this config:
```nginx
server {
    listen 80;
    server_name _;

    # Increase upload size for video uploads
    client_max_body_size 2G;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_cache_bypass $http_upgrade;

        # Longer timeout for video streaming
        proxy_read_timeout 300s;
        proxy_send_timeout 300s;
    }
}
```

```bash
# Enable the site
sudo ln -s /etc/nginx/sites-available/streamvault /etc/nginx/sites-enabled/
sudo nginx -t  # test config
sudo systemctl restart nginx
sudo systemctl enable nginx
```

Your app is now live at: `http://YOUR_EC2_PUBLIC_IP`

---

## Step 5: Seed Demo Data and Create Admin

On first visit, go to your site and the app auto-seeds demo content. A default admin account is created:

- **Email**: `admin@streamvault.com`
- **Password**: `admin123`

**Change this immediately** — log into the admin panel and update it.

---

## Step 6: Adding Your Own Videos

1. Upload your `.mp4` file to S3 (Step 1)
2. Copy the S3 URL
3. Log in as admin → go to `/admin` (or via the navbar dropdown)
4. Click **Add Title** → fill in details
5. Paste the S3 URL into the **Video URL** field
6. Save — the title appears in the catalogue immediately

### Recommended video format
- Format: MP4 (H.264 video, AAC audio)
- Resolution: 1080p or 720p
- Bitrate: 2–5 Mbps for 720p, 5–8 Mbps for 1080p

---

## Step 7: Optional — Custom Domain with Route 53

1. Register a domain in [Route 53](https://console.aws.amazon.com/route53/) (~$12/year for .com)
2. Create a hosted zone for your domain
3. Create an **A record** pointing to your EC2 Elastic IP
4. Add HTTPS with Let's Encrypt:

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

---

## Free Tier Cost Estimate

| Service | Free Tier | After Free Tier |
|---------|-----------|-----------------|
| EC2 t2.micro | 750 hrs/month free (12 months) | ~$8.50/month |
| S3 Storage | 5 GB free | $0.023/GB/month |
| S3 Transfer | 15 GB/month free | $0.09/GB |
| Route 53 | Not free | $0.50/hosted zone/month |

**For a college demo: $0/month for the first 12 months.**

---

## Troubleshooting

### App won't start
```bash
pm2 logs streamvault  # check for errors
node --version        # verify Node 18+
ls dist/              # verify build exists
```

### Videos won't play
- Check the S3 bucket has public read ACL
- Verify the URL in the admin panel matches the exact S3 object URL
- Check CORS is configured on the S3 bucket

### Can't connect to EC2
- Check the Security Group inbound rules allow port 80 and 5000
- Make sure you're using the correct `.pem` key file
- EC2 → Security Groups → Edit inbound rules

### Session resets after server restart
- This is normal with the memory session store
- Users need to log in again after server restart
- For production: use a Redis session store or PostgreSQL sessions

---

## Project Structure

```
streamvault/
├── client/src/
│   ├── pages/           # React pages (home, browse, watch, admin...)
│   ├── components/      # Navbar, ContentCard, ContentRow
│   └── hooks/           # useAuth, use-toast
├── server/
│   ├── routes.ts        # Express API routes
│   ├── storage.ts       # SQLite database layer
│   └── index.ts         # Express server entry point
├── shared/
│   └── schema.ts        # Drizzle ORM schema (users, content, episodes...)
└── streamvault.db       # SQLite database (auto-created)
```

---

## API Reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | None | Register user |
| POST | `/api/auth/login` | None | Login |
| POST | `/api/auth/logout` | None | Logout |
| GET | `/api/auth/me` | None | Current user |
| GET | `/api/content` | None | List all content |
| GET | `/api/content?type=movie` | None | Filter by type |
| GET | `/api/content?search=heist` | None | Search |
| GET | `/api/content/:id` | None | Get single title |
| POST | `/api/content` | Admin | Add title |
| PATCH | `/api/content/:id` | Admin | Update title |
| DELETE | `/api/content/:id` | Admin | Delete title |
| GET | `/api/content/:id/episodes` | None | Get episodes |
| POST | `/api/content/:id/episodes` | Admin | Add episode |
| GET | `/api/history` | User | Watch history |
| POST | `/api/history` | User | Save progress |
| GET | `/api/mylist` | User | My list |
| POST | `/api/mylist` | User | Add to list |
| DELETE | `/api/mylist/:id` | User | Remove from list |
| POST | `/api/seed` | None | Seed demo data |
