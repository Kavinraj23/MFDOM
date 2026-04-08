# Cotton Inventory App

A simple full-stack app for tracking cotton bale inventory.

Farmers can register, post bale counts by field, and review their own posts. Ginners can log in to see recent bale activity, view summary totals, and mark bales as picked up.

## Run it

Backend:

1. Create and activate a Python virtual environment.
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Create a `.env` file in the project root with at least:
   ```env
   JWT_SECRET_KEY=your-secret-key
   ```
4. Start the API:
   ```bash
   uvicorn app.main:app --reload
   ```

Frontend:

1. Install dependencies:
   ```bash
   cd frontend
   npm install
   ```
2. Start the Vite app:
   ```bash
   npm run dev
   ```

By default, the frontend talks to `http://127.0.0.1:8000`. Set `VITE_API_BASE_URL` in the frontend if your API runs elsewhere.

## Notes

- The backend uses SQLite by default (`sqlite:///./app.db`).
- Database migrations are in `alembic/`.