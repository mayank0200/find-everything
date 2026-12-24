# Find Everything — System Architecture

## Overview
Find Everything is organized as a modular monorepo:
- `/frontend` — Next.js 15 App Router, React 19, TypeScript, Tailwind CSS, Lucide Icons, Framer Motion, TanStack Query, Recharts, Leaflet/OpenStreetMap.
- `/backend` — FastAPI, SQLAlchemy 2, Alembic, Pydantic v2, bcrypt password hashing, PyJWT auth, WebSockets, sliding-window rate limiting.
- `/ai-engine` — Hinglish & typo-tolerant intent parser, local 128-dim vector embeddings, grounded RAG pipeline (optional Ollama Llama/Qwen), day-wise Trip Planner, bounded AI Negotiator, Snap & Find metadata matcher.
- `/database` — Production PostgreSQL + PostGIS + pgvector DDL (`schema_postgres_postgis.sql`), 135+ listing Jaipur seed script (`seed_data.py`), and local demo account generator (`create_demo_accounts.py`).
- `/tests` — Automated pytest suite validating auth, RBAC, catalog, Hinglish search, healthcare exclusion, bookings, sandbox payments, idempotency, merchant wizard, AI RAG, and flagship tools.

## Database Modes
- **Local zero-config mode:** `DATABASE_URL=sqlite:///./database/find_everything.db` (WAL mode, FK constraints enabled).
- **Production / Docker mode:** `DATABASE_URL=postgresql+psycopg2://...` with PostGIS `GEOGRAPHY(Point, 4326)` and pgvector `VECTOR(128)` cosine similarity indexes.

## Grounding & Safety Guarantees
- Healthcare, hospitals, pharmacies, doctors, ambulances, and veterinary services are excluded across categories and search guardrails.
- Real Jaipur tourist landmarks use `data_source="verified_info"` with zero fabricated reviews or invented contact info.
- Commercial demo listings are explicitly marked `data_source="demo"`.
- Payment flows without Razorpay keys run inside an explicitly labelled **Sandbox Checkout**.
- Admin accounts are never publicly self-registerable.
