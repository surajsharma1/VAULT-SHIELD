# VaultShield 🛡️

A full-stack cybersecurity web app combining an **AES-256 encrypted password manager** with a suite of **security awareness tools**.

## Tech Stack

| Layer    | Technology                              |
|----------|-----------------------------------------|
| Frontend | React 18 + Vite + React Router v6       |
| Backend  | Node.js + Express 5                     |
| Database | MongoDB (Mongoose)                      |
| Auth     | JWT (7-day expiry) + bcrypt             |
| Crypto   | AES-256 (crypto-js) + Node.js `crypto` |

---

## Features

### 🔐 Password Vault
- Add, edit, delete encrypted password entries
- AES-256 encryption at rest
- One-click password generator
- HaveIBeenPwned breach check (k-anonymity API)

### 🛠 Security Tools
- **Phishing Checker** — URL risk scoring + WHOIS domain age analysis
- **Password Strength Analyzer** — Real-time strength scoring
- **IP Lookup** — GeoIP data for any IP address
- **WHOIS Lookup** — Domain registration details
- **DNS Lookup** — A, MX, NS records
- **Port Scanner** — Common port status check
- **SSL Checker** — HTTPS/SSL availability
- **HTTP Header Analyzer** — Inspect response headers
- **File Hash Checker** — MD5, SHA-1, SHA-256, SHA-512 hashes

---

## Setup

### 1. Clone the repo

```bash
git clone https://github.com/yourusername/vaultshield.git
cd vaultshield
```

### 2. Backend setup

```bash
cd SERVER
npm install
cp .env.example .env
# Fill in your values in .env
npm run dev
```

### 3. Frontend setup

```bash
cd CLIENT
npm install
cp .env.example .env
# Set VITE_API_URL=http://localhost:5000 (or your backend URL)
npm run dev
```

### Environment Variables

**SERVER/.env**
```
PORT=5000
MONGO_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/vaultshield
JWT_SECRET=<random 32+ char string>
ENCRYPTION_KEY=<random 32+ char string>
NODE_ENV=development
```

**CLIENT/.env**
```
VITE_API_URL=http://localhost:5000
```

---

## API Endpoints

### Auth — `/api/auth`
| Method | Path        | Description         |
|--------|-------------|---------------------|
| POST   | `/register` | Create account      |
| POST   | `/login`    | Login + get token   |

### Vault — `/api/vault` (🔒 Protected)
| Method | Path              | Description          |
|--------|-------------------|----------------------|
| GET    | `/`               | Get all passwords    |
| POST   | `/`               | Add password entry   |
| PUT    | `/:id`            | Update entry         |
| DELETE | `/:id`            | Delete entry         |
| POST   | `/breach-check`   | HaveIBeenPwned check |

### Users — `/api/users` (🔒 Protected)
| Method | Path        | Description          |
|--------|-------------|----------------------|
| GET    | `/profile`  | Get user profile     |
| PUT    | `/profile`  | Update profile/password |

### Security — `/api/security` (🔒 Protected)
| Method | Path                 | Description               |
|--------|----------------------|---------------------------|
| POST   | `/scan-url`          | Phishing risk analysis    |
| POST   | `/password-strength` | Password score            |
| POST   | `/ip-lookup`         | GeoIP lookup              |
| POST   | `/whois`             | WHOIS domain info         |
| POST   | `/dns-lookup`        | DNS records               |
| POST   | `/port-scan`         | Port status check         |
| POST   | `/ssl-check`         | SSL/HTTPS check           |
| POST   | `/header-analysis`   | HTTP header inspection    |
| POST   | `/file-hash`         | File hash generation      |

---

## Security Notes

- All vault passwords are AES-256 encrypted before database storage
- JWT tokens expire after 7 days
- Breach checks use k-anonymity (only first 5 chars of SHA-1 hash sent to API)
- All security tool endpoints require authentication
- Never commit `.env` files with real credentials
