# Find Everything — Everything You Need. One Search.

**AI-powered hyperlocal discovery, comparison, recommendation, and booking platform launching in Jaipur, Rajasthan, India.**

> Note: This version strictly excludes healthcare, hospitals, pharmacies, doctors, ambulances, and veterinary services. Commercial listings in the local seed are clearly labelled as demonstration data, and checkouts without Razorpay keys run inside an explicitly labelled **Sandbox Checkout**.

---

## Monorepo Structure

```
/
├── frontend/     # Next.js App Router + React + TypeScript + Tailwind + Leaflet + Recharts
├── backend/      # FastAPI + SQLAlchemy 2 + Alembic + JWT/bcrypt + WebSockets
├── ai-engine/    # Hinglish NLP, local embeddings, RAG pipeline, Trip Planner, AI Negotiator
├── database/     # Postgres+PostGIS+pgvector SQL schema, Jaipur seed (135 listings), demo account script
├── docs/         # Architecture & API documentation
├── tests/        # Automated pytest suite
├── docker-compose.yml
├── .env.example
├── TASKS.md
└── README.md
```

---

## Quick Start on Windows (PowerShell) — Zero Paid API Keys Required

### 1. Copy Environment Template
```powershell
Copy-Item .env.example .env
```

### 2. Set Up Backend Virtual Environment & Seed Jaipur Database
```powershell
# Using uv (recommended, installs Python 3.12 automatically):
uv venv .venv --python 3.12
uv pip install --python .venv\Scripts\python.exe -r backend\requirements.txt

# Seed 30 categories, 11 cities (Jaipur + 10 weekend getaways), and 135 Jaipur listings:
.\.venv\Scripts\python.exe database\seed_data.py

# Create local demo accounts (prints local passwords; admin cannot be self-registered):
.\.venv\Scripts\python.exe database\create_demo_accounts.py
```

### 3. Start the Backend API (Terminal 1)
```powershell
.\.venv\Scripts\uvicorn.exe backend.app.main:app --host 0.0.0.0 --port 8000 --reload
```
- API Docs: http://localhost:8000/docs
- Health Check: http://localhost:8000/api/v1/health

### 4. Start the Frontend (Terminal 2)
```powershell
Set-Location frontend
npm install
npm run dev
```
- Web App: http://localhost:3000

---

## Optional: Run with Docker Compose (PostgreSQL + PostGIS + pgvector + Redis)
```powershell
docker compose up --build
```
To include optional local Ollama AI:
```powershell
docker compose --profile ai up --build
```

---

## Run Automated Tests & Checks

### Backend pytest suite
```powershell
.\.venv\Scripts\pytest.exe tests\test_api.py -v
```

### Frontend type-check & production build
```powershell
Set-Location frontend
npm run type-check
npm run build
```

---

## Key Features Implemented
- **Design System:** Clean white & red theme (`#E31B23`, `#B91018`, `#FFF1F2`, `#FAFAFA`, `#171717`), Plus Jakarta Sans, custom SVG logo (magnifying glass + location pin + letter **F**), responsive desktop/tablet/mobile bottom nav.
- **12-Section Homepage:** Hero with Jaipur Hawa Mahal backdrop & floating universal search bar (animated placeholders, voice search, image search link, Find AI icon, quick actions), 30 categories, Trending carousel, 16 real Jaipur tourist places, Cafes & Restaurants collections, Hidden Gems, Moods, Budgets, Live Deals countdowns, 10 Weekend Getaways, List Your Business banner & Footer with newsletter.
- **Universal Search Engine:** Keyword, Hinglish normalization (`"Jaipur mein ₹500 ke andar best cafe"`), typo tolerance, local vector similarity, List/Grid/Leaflet Map views, advanced filters, sorting & Find It For Me search alerts.
- **Individual Listing Detail Pages:** Gallery, verified/demo badges, tourist destination info (best time, entry fee, history, photo tips, official ticket portal), restaurant menu + food order cart, rooms, partner comparison links, offline product stock, Leaflet map + How to Reach transport deep links, FAQs, reviews, sticky booking panel.
- **Flagship Features:** Find AI RAG Assistant, AI Trip & Day Planner (editable + reorder + route map + PDF print export), Find My Deal Reverse Marketplace + Bounded AI Negotiator (confidential limits), Surprise Me, Meet Halfway, Real Cost Calculator, TimeFit, City Pulse Map, Snap & Find, Offline Product Finder, Comparison Engine (up to 4 items).
- **Auth & Dashboards:** Customer & Business Owner registration (Admin restricted), Demo Mobile OTP (`123456`), Customer Dashboard (14 tabs), 9-step Business Registration Wizard, Merchant Dashboard with Recharts analytics, Admin Governance Dashboard.
- **Bookings & Payments:** Atomic double-booking prevention, coupon validation, idempotency keys, Razorpay Test Mode signature/webhook support + explicit Sandbox Checkout with printable digital receipt.
