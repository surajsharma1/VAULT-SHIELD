# DefendLab 🛡️

A full-stack security tools platform — password vault, phishing scanner, IP/WHOIS/DNS lookup, port scanner, SSL checker, and more.

## Monorepo Structure

```
defend-lab/
├── CLIENT/          # React + Vite frontend (Vercel)
├── SERVER/          # Node.js + Express backend (Render)
├── vercel.json      # Vercel deployment config
├── render.yaml      # Render deployment config
└── package.json     # Monorepo root
```

## Tech Stack

**Frontend** — React 18, React Router v6, Vite  
**Backend** — Node.js, Express 5, MongoDB (Mongoose)  
**Auth** — JWT + bcryptjs  
**Security Tools** — geoip-lite, whois-json, portscanner, validator, axios  

---

## Local Development

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd defend-lab

# Install all dependencies
npm install --workspace=CLIENT
npm install --workspace=SERVER
```

### 2. Configure Environment

```bash
# Backend
cp SERVER/.env.example SERVER/.env
# Fill in MONGO_URI, JWT_SECRET, ENCRYPTION_KEY
```

### 3. Run

```bash
# Both frontend + backend (requires concurrently)
npm run dev

# Or individually
npm run dev:client    # http://localhost:3000
npm run dev:server    # http://localhost:5000
```

---

## Deployment

### Backend → Render

1. Push this repo to GitHub
2. Go to [render.com](https://render.com) → New → Web Service
3. Connect your GitHub repo
4. Render will auto-detect `render.yaml` — confirm the settings:
   - **Root Directory:** `SERVER`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
5. Add environment variables in Render dashboard:
   - `MONGO_URI`
   - `JWT_SECRET`
   - `ENCRYPTION_KEY`
   - `CLIENT_URL` → your Vercel frontend URL (add after deploying frontend)

### Frontend → Vercel

1. Go to [vercel.com](https://vercel.com) → New Project
2. Import your GitHub repo
3. Vercel auto-detects `vercel.json` — confirm:
   - **Build Command:** `npm run build --workspace=CLIENT`
   - **Output Directory:** `CLIENT/dist`
4. Add environment variable:
   - `VITE_API_URL` → your Render backend URL (e.g. `https://defend-lab-server.onrender.com`)
5. Deploy

> **After both are live:** Go back to Render → update `CLIENT_URL` with your Vercel URL to allow CORS.

---

## API Routes

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | `/api/auth/register` | No | Register |
| POST | `/api/auth/login` | No | Login |
| GET | `/api/users/profile` | Yes | Get profile |
| PUT | `/api/users/profile` | Yes | Update profile |
| GET | `/api/vault` | Yes | List passwords |
| POST | `/api/vault` | Yes | Add password |
| PUT | `/api/vault/:id` | Yes | Update password |
| DELETE | `/api/vault/:id` | Yes | Delete password |
| POST | `/api/vault/breach-check` | Yes | HaveIBeenPwned check |
| POST | `/api/security/scan-url` | Yes | Phishing scan |
| POST | `/api/security/password-strength` | Yes | Password strength |
| POST | `/api/security/ip-lookup` | Yes | IP + geo lookup |
| POST | `/api/security/whois` | Yes | WHOIS lookup |
| POST | `/api/security/dns-lookup` | Yes | DNS records |
| POST | `/api/security/port-scan` | Yes | Port scanner |
| POST | `/api/security/ssl-check` | Yes | SSL certificate |
| POST | `/api/security/header-analysis` | Yes | HTTP headers |
| POST | `/api/security/file-hash` | Yes | File hash (MD5/SHA) |

---

## Environment Variables Reference

### SERVER/.env

```env
PORT=5000
MONGO_URI=mongodb+srv://...
JWT_SECRET=minimum_32_char_secret
ENCRYPTION_KEY=minimum_32_char_key
NODE_ENV=production
CLIENT_URL=https://your-app.vercel.app
```

### CLIENT/.env

```env
VITE_API_URL=https://your-backend.onrender.com
```
