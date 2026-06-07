# Vercel Deployment Guide

## What was changed to fix the 404 errors:

### 1. **Created `vercel.json`**
   - Configures Vercel to build the frontend (Vite React) as static files
   - Routes API calls to the serverless backend
   - Handles SPA routing by falling back to index.html for non-API routes

### 2. **Created `api/index.js`**
   - Wraps the Express backend to work with Vercel's serverless functions
   - Vercel automatically detects and handles the `/api` folder

### 3. **Updated `backend/server.js`**
   - Now exports the Express app for Vercel
   - Still supports local development with `app.listen()`

### 4. **Updated `Money Management/package.json`**
   - Added `vercel-build` script for Vercel's build process

### 5. **Created root `package.json`**
   - Manages build coordination for the monorepo

---

## Deployment Steps:

### 1. **Set Environment Variables in Vercel Dashboard**
   Go to your Vercel project settings and add these environment variables:
   
   ```
   PORT=5000
   DATABASE_URL=mongodb+srv://db_user_6969:L5vpKIKI7dCkUpTz@cluster0.1k0nxkh.mongodb.net/bank?appName=Cluster0
   ```

### 2. **Deploy**
   - Push your code to GitHub (the repo should be `riteshrts2k4757-star/Personal-Bank`)
   - Vercel will automatically build and deploy
   - Or use `vercel deploy` from CLI

### 3. **Check Deployment**
   - Frontend will be served from: `https://your-project.vercel.app/`
   - API will be at: `https://your-project.vercel.app/api/`
   - Test with: `https://your-project.vercel.app/api/login`

---

## How It Works:

- **Frontend**: Vite React app builds to `dist/` and is served as static files
- **Backend**: Express server in `api/index.js` runs as Vercel serverless functions
- **Routing**: 
  - All `/api/*` requests → Serverless backend
  - All other routes → Frontend's `index.html` (for SPA routing)

---

## Troubleshooting:

**Still getting 404?**
1. Check that environment variables are set in Vercel dashboard
2. Verify the MongoDB connection string is correct
3. Check Vercel logs: `vercel logs https://your-project.vercel.app`

**API calls failing?**
- Make sure the `DATABASE_URL` environment variable is set
- Check MongoDB connection with: `https://your-project.vercel.app/api/login`

**Build errors?**
- Ensure both `Money Management` and `backend` have all dependencies
- Check that npm install worked for both: `npm install && cd backend && npm install && cd ../Money\ Management && npm install`
