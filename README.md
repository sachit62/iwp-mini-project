# Mini E-Commerce Product Page

A small full-stack project with:
- Plain `HTML`, `CSS`, `JavaScript` frontend
- `Node.js` backend (`Express`)
- SQL database using `SQLite`

The app flow is:
1. User logs in
2. After successful login, user sees one page with clothes products
3. User can add, edit, and delete products

## Project Structure

```text
e-commerce/
  frontend/
    index.html
    style.css
    script.js
  backend/
    package.json
    server.js
    db.js
    schema.sql
    .env.example
```

## Features

- Login required before accessing products page
- Single page for product management
- Clothes products only
- Add product
- Edit product
- Delete product

## Assumptions Made

- Login is simple app-level authentication (single configured username/password)
- Authorization uses a fixed token returned by login
- Product category is fixed as `Clothes`
- SQLite is used as the SQL database to keep setup simple and local
- Frontend runs as static files (no frontend framework/build tools)

## Prerequisites

- Node.js 18+ recommended
- npm

## Backend Setup

1. Go to backend folder:

```bash
cd backend
```

2. Install dependencies:

```bash
npm install
```

3. Create env file from example:

```bash
copy .env.example .env
```

4. (Optional) Edit `.env` values:

```env
PORT=5000
FRONTEND_ORIGIN=*
APP_USERNAME=admin
APP_PASSWORD=admin123
AUTH_TOKEN=mini-ecom-token
DB_FILE=./database.sqlite
```

5. Start backend server:

```bash
npm start
```

Backend will run on:
- `http://localhost:5000`

## SQL Database Setup and Connection

This project uses **SQLite** (SQL database).

### How DB is connected
- Connection code is in `backend/db.js`
- The database file path is read from `DB_FILE` in `.env`
- On startup, backend runs table creation (`CREATE TABLE IF NOT EXISTS products`) automatically

### Schema
- SQL schema is in `backend/schema.sql`
- Main table: `products`
  - `id` (integer primary key)
  - `name` (text)
  - `price` (real)
  - `category` (text, defaults to `Clothes`)
  - `description` (text)

### Manual SQL usage (optional)
You can also manually run SQL from `schema.sql` using any SQLite client if needed.

## Frontend Setup

You can open frontend in either way:

### Option A: Open directly
- Open `frontend/index.html` in browser

### Option B: Serve with a simple static server (recommended)
- Serve `frontend` folder with any static server (for example VS Code Live Server)

## How to Use

1. Start backend (`npm start` inside `backend`)
2. Open frontend (`frontend/index.html`)
3. Login using credentials from `.env` (default):
   - Username: `admin`
   - Password: `admin123`
4. After login, manage clothes products:
   - Add product
   - Edit product
   - Delete product

## API Endpoints

- `POST /api/login`
- `GET /api/products` (auth required)
- `POST /api/products` (auth required)
- `PUT /api/products/:id` (auth required)
- `DELETE /api/products/:id` (auth required)

## Notes

- CORS is enabled from backend and controlled by `FRONTEND_ORIGIN`
- If frontend and backend use different host/port, keep backend running at configured API base URL (`http://localhost:5000/api` in `frontend/script.js`)
