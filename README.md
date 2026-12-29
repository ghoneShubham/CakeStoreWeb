# Crumb & Candle

FastAPI + PostgreSQL backend with a **React + Vite + Tailwind CSS + Three.js** frontend.

## Setup

1. Install PostgreSQL and create the database:
   ```bash
   createdb -U postgres bakery
   ```
2. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Copy `.env.example` to `.env` and fill in `DATABASE_URL` and `ADMIN_KEY`.
4. Install frontend dependencies and build:
   ```bash
   cd frontend
   npm install
   npm run build
   ```
5. Start the app from the project root:
   ```bash
   uvicorn main:app --reload
   ```

## Frontend development (hot reload)

Run FastAPI on port `8000` and Vite on port `5173` (API and `/uploads` requests proxy automatically):

```bash
cd frontend
npm run dev
```

- **Shop:** `http://localhost:8000` (or `http://localhost:5173` during Vite dev)
- **Admin:** `http://localhost:8000/#/admin` (or `/admin.html`)
