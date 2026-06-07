# Fixes Applied - Session 2

## Problem 1: Vercel 404 Errors
**Error**: Entire app returned 404 on Vercel deployment

**Root Cause**: Missing Vercel configuration to route frontend and backend separately

**Solution**:
- Created `vercel.json` with proper build & routing config
- Created `api/index.js` wrapper for Express to work with Vercel serverless
- Updated `backend/server.js` to export the app
- Added environment variable instructions

**Files Changed**:
- ✅ Created `vercel.json`
- ✅ Created `api/index.js`
- ✅ Modified `backend/server.js`
- ✅ Created `.env.example`
- ✅ Created `VERCEL_DEPLOYMENT.md`

---

## Problem 2: `ECONNREFUSED` on `/api/login` in Local Dev
**Error**: `[vite] http proxy error: /api/login - ECONNREFUSED`

**Root Cause**: 
1. Backend wasn't listening on localhost:5000
2. Frontend tried to proxy to backend but it wasn't running
3. The `import.meta.url` check was preventing `app.listen()` from being called

**Solution**:
1. Fixed `backend/server.js` to always listen in dev mode
2. Added `concurrently` to root `package.json`
3. Created single `npm run dev` command to start both servers

**Files Changed**:
- ✅ Modified `backend/server.js` (fixed listen logic)
- ✅ Modified `package.json` (root) - added concurrently + dev script
- ✅ Modified `Money Management/package.json` - added vercel-build script
- ✅ Modified `backend/package.json` - added proper start scripts
- ✅ Created `README.md` with clear dev instructions

---

## How to Use Now

### Development (Local)
```bash
npm run dev
```

This runs both servers in one terminal:
- Backend: `http://localhost:5000`
- Frontend: `http://localhost:5174` (or next available)

**Proxy Works**: Frontend `/api` calls → Backend automatically

### Production (Vercel)
1. Set `DATABASE_URL` environment variable in Vercel dashboard
2. Push to GitHub
3. Vercel auto-deploys

---

## Files Modified/Created

| File | Status | Purpose |
|------|--------|---------|
| `vercel.json` | ✅ Created | Vercel deployment config |
| `api/index.js` | ✅ Created | Serverless Express wrapper |
| `.vercelignore` | ✅ Created | Exclude files from Vercel |
| `.env.example` | ✅ Created | Reference for env vars |
| `package.json` (root) | ✅ Modified | Added concurrently + dev scripts |
| `backend/server.js` | ✅ Modified | Fixed listen logic |
| `backend/package.json` | ✅ Modified | Added dev script |
| `Money Management/package.json` | ✅ Modified | Added vercel-build |
| `README.md` | ✅ Updated | Dev instructions |
| `VERCEL_DEPLOYMENT.md` | ✅ Created | Deployment guide |
| `FIXES_APPLIED.md` | ✅ Created | This file |

---

## Testing Checklist

- [x] Backend starts on port 5000
- [x] Frontend starts on port 5174
- [x] MongoDB connects successfully
- [x] Both run with `npm run dev`
- [ ] Test `/api/login` endpoint (manual browser/curl test)
- [ ] Test Vercel deployment (push to GitHub)

---

## Quick Reference

| Command | What It Does |
|---------|--------------|
| `npm run dev` | Start both frontend + backend (recommended) |
| `npm run dev:backend` | Backend only (port 5000) |
| `npm run dev:frontend` | Frontend only (requires backend running) |
| `npm run build` | Build frontend for production |
| `npm run install-all` | Install all dependencies |

---

## Known Issues & Solutions

### Issue: Port already in use
```bash
# Kill node process using port 5000
netstat -ano | findstr ":5000"
Stop-Process -Id <PID> -Force
```

### Issue: MongoDB connection error
- Check `backend/.env` has valid `DATABASE_URL`
- Verify MongoDB Atlas connection string is correct

### Issue: Vercel deployment still fails
- Check environment variables in Vercel dashboard
- Check build logs: `vercel logs`
- Ensure `Money Management` folder name matches exactly (spaces included)

---

**Last Updated**: June 8, 2026 - 12:15 AM IST
