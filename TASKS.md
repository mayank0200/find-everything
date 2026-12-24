# Find Everything — Development Tasks

**Brand:** Find Everything | **AI Assistant:** Find AI | **Launch City:** Jaipur, Rajasthan, India

## Phase 1 — Project Structure, Design System, Homepage & Discovery
- [x] Inspect workspace and local runtimes (Node 22.14, npm 10.9, Python 3.12 via uv)
- [x] Create monorepo structure (`/frontend`, `/backend`, `/database`, `/ai-engine`, `/docs`, `/tests`)
- [x] Create `docker-compose.yml`, `.env.example`, and `README.md` with Windows PowerShell setup
- [x] Design system tokens (`#E31B23`, `#B91018`, `#FFF1F2`, `#FFFFFF`, `#FAFAFA`, `#171717`, `#71717A`, `#E5E7EB`, `#16A34A`), Plus Jakarta Sans, custom SVG logo
- [x] Build 12-section Homepage (Hero, 30 Categories, Trending, Tourist Places, Cafes & Restaurants, Hidden Gems, Moods, Budgets, Live Deals, Weekend Getaways, List Your Business, Footer)
- [x] Build Universal Search Results (List/Grid/Map views, filters, sort, compare tray)
- [x] Build Category directory and Individual Listing Detail pages

## Phase 2 — Database, Backend APIs, Auth & Customer Dashboard
- [x] PostgreSQL + PostGIS + pgvector production schema (`/database/schema_postgres_postgis.sql`)
- [x] SQLAlchemy 2 normalized models covering 40+ domain tables (SQLite local fallback + Postgres)
- [x] Alembic migrations configuration (`backend/alembic.ini`, `backend/alembic/env.py`)
- [x] Seed 135 Jaipur listings across all 30 non-medical categories & 15+ Jaipur areas + 10 weekend getaways
- [x] Secure authentication (bcrypt password hashing, JWT, RBAC: Customer, Merchant, Admin, Super Admin)
- [x] Secure local demo account creation script (`/database/create_demo_accounts.py`)
- [x] Customer Dashboard (14 tabs: overview, bookings, orders, wishlist, trips, deal requests, search alerts, history, notifications, reviews, payments, coupons, AI chats, settings)
- [x] Merchant 9-step Business Registration Wizard

## Phase 3 — Bookings, Orders, Payments, Merchant & Admin Dashboards
- [x] Double-booking-safe transactional booking engine with coupon validation & real cost breakdown
- [x] Food/product order & pickup reservation workflow
- [x] Razorpay Test Mode integration + signature verification + webhook + idempotency + explicit Sandbox Checkout
- [x] Full Merchant Dashboard with Recharts analytics, inventory/menu, bookings, orders, offers & reviews
- [x] Secure Admin Dashboard with analytics, verification queue, moderation, audit logs, AI search monitoring

## Phase 4 — Maps, Comparison, Trip Planner & Flagship Features
- [x] Leaflet + OpenStreetMap interactive maps, geolocation, routing estimates & "How to Reach" transport panel
- [x] Up-to-4 listing Comparison Engine + partner referral price comparisons
- [x] AI Trip & Day Planner with day-wise editing, reorder, delete, route map, share & PDF print view
- [x] Find My Deal reverse marketplace & AI Negotiator (confidential limits)
- [x] Surprise Me, Meet Halfway, Real Cost Calculator, TimeFit, City Pulse, Snap & Find, Find It For Me, Offline Product Finder

## Phase 5 — Find AI, Semantic Search & Personalization
- [x] Local vector embeddings & pgvector-ready RAG pipeline (`/ai-engine`)
- [x] Hinglish + natural language + typo-tolerant intent extraction
- [x] Ollama (Llama/Qwen) pluggable LLM integration with zero-key grounded fallback
- [x] Find AI conversational UI with history, voice input, image upload, recommendation cards & budget breakdown

## Phase 6 — Testing, Builds, Verification & Documentation
- [x] Automated backend API & workflow tests (`pytest` — 7/7 passed)
- [x] Customer and Merchant end-to-end booking/payment/negotiation flow verified
- [x] Frontend type-check (`tsc --noEmit` — 0 errors)
- [x] Frontend production build (`next build` — 35/35 pages compiled cleanly)
- [x] Complete Windows PowerShell README and architecture docs
