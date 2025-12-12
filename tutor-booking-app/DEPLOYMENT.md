# Deployment Guide: Tutor Booking App (MongoDB Atlas + Production)

This guide walks you through deploying the Tutor Booking System to production using MongoDB Atlas.

## 1. MongoDB Atlas Setup

1.  **Create Account**: Sign up at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2.  **Create Cluster**: 
    - Click "Create New Cluster".
    - Select **Shared** (Free Tier) for testing or **Dedicated** for production.
    - Choose a provider (AWS/GCP/Azure) and region close to your deployment users.
3.  **Database User**:
    - Go to **Security > Database Access**.
    - Click "Add New Database User".
    - Method: Password.
    - Username: `tutor_app_user` (example).
    - Password: Generate a strong password (save this!).
    - Role: "Read and write to any database" (or restrict to specific DB).
4.  **Network Access**:
    - Go to **Security > Network Access**.
    - Click "Add IP Address".
    - For Production (easier setup): "Allow Access from Anywhere" (`0.0.0.0/0`).
    - *Better Security*: Whitelist the specific IPs of your backend hosting server (Render/Heroku static IPs if available).
5.  **Get Connection String**:
    - Click **Database > Connect**.
    - Select "Connect your application".
    - Driver: Node.js (Version 4.1 or later).
    - Copy the connection string. It looks like:
      `mongodb+srv://<username>:<password>@cluster0.abcd.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`

## 2. Environment Variables

Configure these in your hosting provider (Render, Vercel, Heroku, etc.).

### Backend Variables
| Variable | Value / Notes |
| :--- | :--- |
| `MONGO_URI` | The connection string from step 1. Replace `<password>` with real password. Add DB name after `/`: `...mongodb.net/tutor-db?...` |
| `JWT_SECRET` | A long random string (e.g. generated via `openssl rand -base64 32`). |
| `PORT` | `5000` (or `10000` for Render). |
| `CLIENT_URL` | The URL of your deployed frontend (e.g. `https://my-tutor-app.vercel.app`). **Critical for CORS**. |
| `FORCE_SEED`| Set to `true` ONLY if you need to run the seed script on production. |

### Frontend Variables
| Variable | Value / Notes |
| :--- | :--- |
| `REACT_APP_API_URL` | The URL of your deployed backend (e.g. `https://my-tutor-api.onrender.com`). No trailing slash. |

## 3. Deployment Steps

### Backend Hosting (e.g. Render/Heroku)
1.  Connect your repo.
2.  Set Build Command: `npm install` (inside backend folder).
3.  Set Start Command: `node server.js` (inside backend folder).
4.  **Add Environment Variables** defined above.
5.  Deploy.

### Frontend Hosting (e.g. Vercel/Netlify)
1.  Connect your repo.
2.  Set Root Directory: `frontend`.
3.  Set Build Command: `npm run build`.
4.  Set Output Directory: `build`.
5.  **Add Environment Variables** (`REACT_APP_API_URL`).
6.  Deploy.

## 4. Post-Deployment

### Health Check
Visit `https://<YOUR_BACKEND_URL>/api/health` to confirm the database is connected. You should see `{"ok":true,"db":"connected"}`.

### Seeding Production Data (Optional)
**Warning**: This clears existing data if your seed script is configured that way (it is).
1.  Run locally pointing to remote DB (easiest):
    ```bash
    # In backend directory
    export MONGO_URI="your_production_connection_string"
    export FORCE_SEED=true
    node seed.js
    ```

### Migrations
If you are upgrading from an older version with data:
1.  Backup your data (Mongodump or Atlas Backup).
2.  Run migration:
    ```bash
    export MONGO_URI="your_production_connection_string"
    node migrations/updateStatuses.js
    ```

## 5. Security Checklist
- [ ] **TLS/SSL**: Atlas enforces TLS by default. Ensure your connection string has no `ssl=false`.
- [ ] **IP Whitelist**: Try to restrict Network Access to your hosting provider's IPs if possible.
- [ ] **Secrets**: Never commit `.env` files.
- [ ] **Least Privilege**: If possible, create a DB user that only has `readWrite` on the `tutor-db` database, not full atlas admin.
- [ ] **Monitoring**: Enable "Alerts" in Atlas for "Connections" and "Query Targeting" (slow queries).

## C. Connection Tuning
Our `db.js` uses:
- `maxPoolSize: 20`: Good for starting. Increase if you see high "Checkouts" in Atlas metrics.
- `serverSelectionTimeoutMS: 5000`: Fails fast if DB is unreachable to avoid hanging requests.
- `exponential backoff`: Retries connection 3 times before crashing, useful for transient network blips during deployments.
