# College Management Portal (EduAdmin)

A complete, modern College Management Portal web application with a React frontend, Node.js/Express backend, and MongoDB database. It includes an admin dashboard and full CRUD management for students, faculty, departments, attendance, fees, exams/results, timetable, and reports.

## Features

- **Admin authentication**: Secure login/logout with JWT.
- **Dashboard**: Live statistics, charts (fees, attendance, department distribution, exam performance), and recent activity.
- **Student management**: Add, edit, delete, and search students.
- **Faculty management**: Add, edit, delete, and search faculty members.
- **Department management**: Create and manage academic departments.
- **Attendance management**: Mark and track attendance with filters.
- **Fees management**: Track billed/paid amounts, due dates, and payment status.
- **Examinations & results**: Record marks; grade and pass/fail are calculated automatically.
- **Timetable management**: Manage class schedules by day, department, and faculty.
- **Reports**: Printable overview report with summaries and charts.
- **Responsive UI**: Works on desktop, tablet, and mobile.
- **Validation & error handling**: Server-side validation and friendly client feedback.

## Tech Stack

- **Frontend:** React (Vite), React Router, Axios, Recharts, React Icons, React Hot Toast
- **Backend:** Node.js, Express.js, Mongoose, JWT, bcryptjs
- **Database:** MongoDB

## Project Structure

```text
CollegeManagementPortal/
├── backend/
│   ├── config/           # Database connection
│   ├── middleware/       # Auth middleware
│   ├── models/           # Mongoose models
│   ├── routes/           # API routes
│   ├── utils/            # Helpers
│   ├── .env.example
│   ├── package.json
│   ├── seed.js           # Creates admin + sample data
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── api/          # Axios client
│   │   ├── components/   # Layout, Modal, shared UI
│   │   ├── context/      # Auth context
│   │   ├── pages/        # App pages
│   │   ├── styles/       # CSS
│   │   ├── utils/        # Format helpers
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## Prerequisites

- **Node.js** (v18+ recommended)
- **npm**
- **MongoDB** running locally (or a MongoDB Atlas connection string)

## Setup & Run

### 1. Clone / open the project

```bash
cd CollegeManagementPortal
```

### 2. Backend setup

```bash
cd backend
npm install
```

Create your environment file (or edit the provided `.env`):

```bash
# Windows (PowerShell)
Copy-Item .env.example .env
```

Update `backend/.env` as needed:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/college_management_portal
JWT_SECRET=replace_with_a_long_random_secret
CLIENT_URL=http://localhost:5173
NODE_ENV=development

# Admin bootstrap credentials (used on server startup and by `npm run seed`)
ADMIN_NAME=System Admin
ADMIN_EMAIL=admin@college.edu
ADMIN_PASSWORD=Admin@123
```

> `CLIENT_URL` must match the frontend origin exactly (scheme + host + port, without a trailing slash). The backend only permits CORS requests from that origin.

Seed the database with an admin account and sample data (recommended for first run):

```bash
npm run seed
```

Start the backend server:

```bash
npm run dev
```

The API will run at `http://localhost:5000` (health check: `http://localhost:5000/api/health`).

### 3. Frontend setup

Open a new terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env` from `frontend/.env.example` and set the backend API URL:

```env
VITE_API_URL=http://localhost:5000/api
```

Then start the app:

```bash
npm run dev
```

The app will run at `http://localhost:5173`. All API requests use `VITE_API_URL`. Keep backend variables such as `JWT_SECRET`, `MONGO_URI`, and `CLIENT_URL` in `backend/.env` only — never in `frontend/.env`.

## Default Admin Login

The backend ensures the admin account from `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` exists **on every server startup**:

- If the admin does not exist, it is created (hashed with bcrypt).
- If the admin exists but `ADMIN_PASSWORD` changed, the stored password hash is synchronized to the new value.
- Existing role/active state is normalized to an active `admin`.

With the default local values:

- **Email:** `admin@college.edu`
- **Password:** `Admin@123`

On Render/Vercel production, set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_NAME` in the **backend** service environment variables and redeploy; no manual seed run or database access is required to create or fix the first admin account.

## API Overview

All `/api/*` routes (except login and health) require a Bearer token.

- `POST /api/auth/login` — Admin login
- `GET /api/auth/me` — Current user
- `POST /api/auth/logout` — Logout
- `GET/POST/PUT/DELETE /api/students`
- `GET/POST/PUT/DELETE /api/faculty`
- `GET/POST/PUT/DELETE /api/departments`
- `GET/POST/PUT/DELETE /api/attendance`
- `GET/POST/PUT/DELETE /api/fees`
- `GET/POST/PUT/DELETE /api/exams`
- `GET/POST/PUT/DELETE /api/timetables`
- `GET /api/dashboard/stats` — Dashboard aggregates
- `GET /api/reports/overview` — Reports aggregates

## Environment Variables

**Backend (`backend/.env`)**

| Variable | Description | Local example |
|---|---|---|
| `PORT` | Backend server port (required) | `5000` |
| `MONGO_URI` | MongoDB connection string (required) | `mongodb://127.0.0.1:27017/college_management_portal` |
| `JWT_SECRET` | Secret used to sign JWTs (required) | `replace_with_a_long_random_secret` |
| `CLIENT_URL` | Allowed frontend origin for CORS (required) | `http://localhost:5173` |
| `NODE_ENV` | Node environment | `development` |
| `ADMIN_EMAIL` | Admin account email (bootstrap on startup and seed) | `admin@college.edu` |
| `ADMIN_PASSWORD` | Admin account password (bootstrap on startup and seed; changing it syncs the stored hash) | `Admin@123` |
| `ADMIN_NAME` | Admin account display name | `System Admin` |

**Frontend (`frontend/.env`)**

| Variable | Description | Local example |
|---|---|---|
| `VITE_API_URL` | Backend API base URL used by the browser (required) | `http://localhost:5000/api` |
| `API_PROXY_TARGET` | Optional Vite dev proxy target when `VITE_API_URL` is relative (e.g. `/api`) | `http://localhost:5000` |

## Notes

- Make sure MongoDB is running before starting the backend.
- The admin account is created/synchronized automatically from `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` when the backend starts. `npm run seed` uses the same logic and additionally inserts sample data only when there are no departments.
- For production, set a strong `JWT_SECRET`, use a production MongoDB URI, set `CLIENT_URL` to your deployed frontend origin (e.g. `https://your-frontend-domain.com`), set `ADMIN_EMAIL`/`ADMIN_PASSWORD`/`ADMIN_NAME` (the backend logs `Admin account ready (...)` on startup without printing the password), set `VITE_API_URL` to your deployed backend API URL (e.g. `https://your-backend-domain.com/api`) at build time, and build the frontend (`npm run build`).
- Only `VITE_*` variables are exposed to browser code. Never put backend secrets (`JWT_SECRET`, `MONGO_URI`, admin credentials, etc.) in `frontend/.env`.

## Scripts

**Backend**
- `npm run dev` — Start server with nodemon
- `npm start` — Start server
- `npm run seed` — Seed admin and sample data

**Frontend**
- `npm run dev` — Start Vite dev server
- `npm run build` — Production build
- `npm run preview` — Preview production build
