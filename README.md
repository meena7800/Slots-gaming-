# IndSlots Demo - Starter Repo (Simulated games, NO real money)
This repo contains a simple static frontend (`public/index.html`) and a minimal Node.js/Express backend (`server.js`) that uses a file `db.json` to store users, games and withdraw requests.

## How to run locally (Android Termux / PC)
1. Place `index.html` inside `public/` folder.
2. Ensure `server.js`, `package.json` are in project root.
3. Install dependencies:
   ```
   npm install
   ```
4. Start server:
   ```
   npm start
   ```
5. Open browser: `http://localhost:3000` (or your server URL).

## Notes
- This is a demo/prototype. Not production ready.
- No real payments integrated. Withdrawals are simulated and require admin approval via `/api/admin/approve`.
- For production use, replace file-based DB with PostgreSQL, add auth, validations, KYC, and payment gateway.
