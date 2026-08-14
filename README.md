# 🍽️ RFID Meal Scanning System
**Stack: HTML + CSS + JavaScript + Node.js + Express + MySQL**

---

## 📁 Project Structure

```
rfid-vanilla/
├── frontend/
│   ├── index.html          ← Single HTML file, all 4 pages
│   ├── css/
│   │   └── style.css       ← All styles (blobs, glassmorphism, animations)
│   └── js/
│       ├── api.js          ← fetch() wrappers for every API endpoint
│       ├── ui.js           ← Toast, page routing, DOM helpers
│       ├── admin.js        ← Dashboard, Students, Caterers, Menu, Logs logic
│       └── register.js     ← Student & Caterer registration flows
│
├── backend/
│   ├── server.js           ← Express app entry point
│   ├── package.json        ← Node.js dependencies
│   ├── .env                ← DB credentials (never commit this)
│   ├── config/
│   │   └── db.js           ← MySQL connection pool (mysql2)
│   └── routes/
│       ├── students.js     ← /api/students CRUD + /api/students/scan
│       └── caterers.js     ← /api/caterers, /api/menu, /api/logs
│
└── database/
    └── schema.sql          ← MySQL table definitions + seed data
```

---

## 🚀 Setup Instructions

### Step 1 — MySQL Database
```bash
# Log into MySQL
mysql -u root -p

# Run the schema (creates DB + tables + seed data)
mysql -u root -p < database/schema.sql
```

### Step 2 — Backend (Node.js + Express)
```bash
cd backend

# Install dependencies
npm install

# Configure your database credentials
# Edit .env and set DB_PASSWORD to your MySQL password

# Start the server
npm run dev        # Development (auto-restart with nodemon)
# OR
node server.js     # Production
```
Server runs at: **http://localhost:3000**

### Step 3 — Frontend (HTML)
Open `frontend/index.html` directly in a browser, OR serve it via the backend (already configured with `express.static`):
```
http://localhost:3000
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/students` | Get all students |
| POST | `/api/students` | Register new student |
| PUT | `/api/students/:id` | Update student |
| DELETE | `/api/students/:id` | Delete student |
| POST | `/api/students/scan` | Process RFID scan |
| GET | `/api/caterers` | Get all caterers |
| POST | `/api/caterers` | Register caterer |
| PUT | `/api/caterers/:id` | Update caterer |
| PATCH | `/api/caterers/:id/toggle` | Toggle active status |
| GET | `/api/menu` | Get all menu items |
| POST | `/api/menu` | Add menu item |
| PUT | `/api/menu/:id/price` | Update price |
| PATCH | `/api/menu/:id/toggle` | Toggle availability |
| GET | `/api/logs` | Get all scan logs |
| GET | `/api/logs/stats` | Dashboard KPI stats |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5 + CSS3 + Vanilla JavaScript |
| Backend | Node.js + Express.js |
| Database | MySQL |
| DB Driver | mysql2 (connection pool) |
| Fonts | Google Fonts (Plus Jakarta Sans + Fira Code) |
| Styling | Pure CSS3 — Glassmorphism, Gradients, CSS Animations |
