# Personal-Bank - Money Management Application

A modern, premium money management app with ACID transactions, instant loans, and real-time ledger.

## 🏗️ Architecture

This is a **monorepo** with:
- **Frontend**: Vite + React (SPA)
- **Backend**: Node.js + Express + MongoDB

## 📋 Prerequisites

- Node.js 16+
- npm or yarn
- MongoDB Atlas account (or local MongoDB)

## 🚀 Quick Start

### 1. **Install All Dependencies**
```bash
npm run install-all
```

This installs:
- Root dependencies (concurrently)
- Backend dependencies
- Frontend dependencies

### 2. **Setup Environment Variables**

**Backend** (`backend/.env`):
```env
PORT=5000
DATABASE_URL=mongodb+srv://your_username:your_password@cluster.mongodb.net/bank
```

### 3. **Run Development (Both Servers)**
```bash
npm run dev
```

This starts:
- **Frontend**: http://localhost:5173 (Vite dev server)
- **Backend**: http://localhost:5000 (Express API)

The frontend will automatically proxy API calls to the backend.

### Alternative: Run Servers Separately

**Terminal 1 - Backend**:
```bash
npm run dev:backend
```

**Terminal 2 - Frontend**:
```bash
npm run dev:frontend
```

## 🔧 Available Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Run both frontend + backend (recommended) |
| `npm run dev:frontend` | Frontend only (requires backend running) |
| `npm run dev:backend` | Backend only |
| `npm run build` | Build frontend for production |
| `npm run install-all` | Install all dependencies |

## 🌐 Deployment (Vercel)

See [VERCEL_DEPLOYMENT.md](./VERCEL_DEPLOYMENT.md) for detailed deployment instructions.

### Quick Deploy:
1. Set environment variables in Vercel dashboard
2. Push to GitHub
3. Vercel auto-deploys

## 📡 API Endpoints

All endpoints are prefixed with `/api`:

- `POST /api/login` - Login with username & PIN
- `POST /api/register` - Create new account
- `POST /api/transfer` - Transfer money (ACID transaction)
- `POST /api/loan` - Request loan
- `POST /api/close` - Close account
- `GET /api/account/:username` - Get account details
- `POST /api/summarize` - Get AI financial summary

## 🛠️ Troubleshooting

### Error: `[vite] http proxy error: /api/login - ECONNREFUSED`
**Solution**: Backend server is not running. Use `npm run dev` to start both servers.

### MongoDB Connection Error
**Solution**: Check that `DATABASE_URL` environment variable is set and valid.

### Build Error: `Money Management folder not found`
**Solution**: Ensure the folder structure is correct:
```
React Money management/
├── Money Management/       (Frontend)
├── backend/                (Backend)
├── package.json            (Root)
└── vercel.json             (Deployment config)
```

## 📚 Project Structure

```
├── Money Management/           # Frontend (Vite + React)
│   ├── src/
│   │   ├── App.jsx            # Main app component
│   │   ├── main.jsx           # Entry point
│   │   └── index.css          # Styles
│   └── package.json
├── backend/                    # Backend (Express + MongoDB)
│   ├── server.js              # API routes & DB logic
│   └── package.json
├── api/                        # Vercel serverless wrapper
│   └── index.js               # Export Express app
├── package.json               # Root (manages both)
└── vercel.json                # Deployment config
```

## 🔐 Security Notes

- PINs are stored as plain numbers (for demo only—use bcrypt in production)
- Never commit `.env` files with real credentials
- See `.env.example` for reference

## 📝 License

MIT

---

**Last Updated**: June 2026