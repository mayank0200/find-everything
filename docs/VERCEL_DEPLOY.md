# Deploying Find Everything to Vercel

This monorepo is pre-configured for **zero-error Vercel deployment**.

## Step 1: Import Repository on Vercel
1. Open https://vercel.com/new and import `https://github.com/mayank0200/find-everything`.
2. In **Project Settings → Root Directory**, set **`frontend`** (recommended for Next.js App Router).
   - *(Even if left at `.`, root `vercel.json` points install/build/output to `frontend/`.)*
3. Click **Deploy** — builds cleanly out of the box!

## Step 2: Connect Full FastAPI Backend (Optional / Production)
When running the Python backend (`backend/` + `ai-engine/`) on Render, Railway, Fly.io, or a VPS:
1. In Vercel **Project Settings → Environment Variables**, add:
   - `BACKEND_API_URL` = `https://your-fastapi-domain.com` (recommended — proxies seamlessly through `/api/v1/*` with zero CORS issues)
   - OR `NEXT_PUBLIC_API_URL` = `https://your-fastapi-domain.com/api/v1`
2. Redeploy on Vercel.

Until `BACKEND_API_URL` is configured, `/api/v1/[...path]` serves clean fallback responses for categories, homepage layout, and search so your live Vercel site never throws network errors.
