# Crumb & Candle
1. Install PostgreSQL, then create the database:  createdb -U postgres bakery
2. pip install -r requirements.txt
3. Set DATABASE_URL and ADMIN_KEY, then start:  uvicorn main:app --reload

DATABASE_URL format: postgresql://postgres:YOUR_PASSWORD@localhost:5432/bakery
Shop: http://localhost:8000   Admin: /admin.html
