# ShiftPro — Employee Shift Scheduling & Attendance Management System

A production-ready, full-stack MERN application for managing employee shifts, attendance, and leaves with role-based access control.

---

## 🚀 Tech Stack

| Layer      | Technology                              |
|------------|-----------------------------------------|
| Frontend   | React 18, Vite, Tailwind CSS, Recharts |
| Backend    | Node.js, Express.js                     |
| Database   | MongoDB (Mongoose)                      |
| Auth       | JWT (Access + Refresh tokens)           |
| State      | Context API                             |
| Routing    | React Router DOM v6                     |
| Validation | Joi                                     |

---

## 📁 Project Structure

```
shift-scheduling/
├── backend/
│   ├── config/
│   │   └── database.js              # MongoDB connection
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── employee.controller.js
│   │   ├── shift.controller.js      # With concurrency handling
│   │   ├── attendance.controller.js # With idempotency
│   │   ├── leave.controller.js
│   │   └── dashboard.controller.js
│   ├── middleware/
│   │   ├── auth.middleware.js       # protect + authorize (RBAC)
│   │   ├── errorHandler.js          # Global error handler
│   │   └── notFound.js
│   ├── models/
│   │   ├── User.model.js
│   │   ├── Shift.model.js
│   │   ├── Attendance.model.js
│   │   └── Leave.model.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── employee.routes.js
│   │   ├── shift.routes.js
│   │   ├── attendance.routes.js
│   │   ├── leave.routes.js
│   │   └── dashboard.routes.js
│   ├── utils/
│   │   ├── jwt.utils.js
│   │   ├── response.utils.js
│   │   ├── AppError.js
│   │   └── seeder.js
│   ├── validators/
│   │   └── index.js                 # All Joi schemas
│   ├── server.js
│   ├── .env.example
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── common/index.jsx     # Modal, Table, Badge, Pagination…
    │   │   └── layout/
    │   │       ├── AppLayout.jsx
    │   │       ├── Sidebar.jsx
    │   │       └── Topbar.jsx
    │   ├── context/
    │   │   └── AuthContext.jsx
    │   ├── hooks/
    │   │   └── useApi.js            # useFetch, useMutation, useDebounce
    │   ├── pages/
    │   │   ├── auth/                # Login, Register
    │   │   ├── dashboard/           # Charts & stats
    │   │   ├── employees/           # Full CRUD
    │   │   ├── shifts/              # Table + Calendar views
    │   │   ├── attendance/          # Check-in/out + history
    │   │   ├── leaves/              # Apply, approve, reject
    │   │   └── ProfilePage.jsx
    │   ├── services/
    │   │   └── api.js               # Axios + auto token refresh
    │   ├── App.jsx                  # Routes + Protected routes
    │   └── main.jsx
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    └── package.json
```

---

## ⚙️ Setup & Run

### Prerequisites
- Node.js v18+
- MongoDB (local or Atlas)

### 1. Clone & Install

```bash
# Backend
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secrets

# Frontend
cd ../frontend
npm install
```

### 2. Configure Environment

Edit `backend/.env`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/shift_scheduling
JWT_ACCESS_SECRET=your_super_secret_access_key_min_32_chars
JWT_REFRESH_SECRET=your_super_secret_refresh_key_min_32_chars
JWT_ACCESS_EXPIRES=15m
JWT_REFRESH_EXPIRES=7d
CLIENT_URL=http://localhost:5173
```

### 3. Seed Sample Data

```bash
cd backend
npm run seed
```

This creates:
- 1 Admin, 2 Managers, 8 Employees
- 7 days of historical shifts + 14 days upcoming
- Attendance records for last 7 days
- 3 leave requests

### 4. Run Development Servers

```bash
# Terminal 1 — Backend
cd backend
npm run dev        # Runs on :5000

# Terminal 2 — Frontend
cd frontend
npm run dev        # Runs on :5173
```

Open **http://localhost:5173**

---

## 🔑 Demo Credentials

| Role     | Email                        | Password     |
|----------|------------------------------|--------------|
| Admin    | admin@shiftpro.com           | password123  |
| Manager  | sarah.chen@shiftpro.com      | password123  |
| Manager  | james.wilson@shiftpro.com    | password123  |
| Employee | emily.r@shiftpro.com         | password123  |
| Employee | michael.p@shiftpro.com       | password123  |

---

## 🔐 API Reference

### Auth
| Method | Endpoint            | Access  | Description       |
|--------|---------------------|---------|-------------------|
| POST   | /api/auth/register  | Public  | Register user     |
| POST   | /api/auth/login     | Public  | Login             |
| POST   | /api/auth/refresh   | Public  | Refresh token     |
| POST   | /api/auth/logout    | Auth    | Logout            |
| GET    | /api/auth/me        | Auth    | Get profile       |

### Employees
| Method | Endpoint                 | Access         |
|--------|--------------------------|----------------|
| GET    | /api/employees           | Admin, Manager |
| POST   | /api/employees           | Admin, Manager |
| GET    | /api/employees/:id       | Admin, Manager |
| PUT    | /api/employees/:id       | Admin, Manager |
| DELETE | /api/employees/:id       | Admin only     |
| GET    | /api/employees/managers  | Admin, Manager |

### Shifts
| Method | Endpoint              | Access         |
|--------|-----------------------|----------------|
| GET    | /api/shifts           | All (filtered) |
| POST   | /api/shifts           | Admin, Manager |
| GET    | /api/shifts/:id       | All            |
| PUT    | /api/shifts/:id       | Admin, Manager |
| DELETE | /api/shifts/:id       | Admin, Manager |
| GET    | /api/shifts/calendar  | All (filtered) |

### Attendance
| Method | Endpoint                   | Access         |
|--------|----------------------------|----------------|
| POST   | /api/attendance/checkin    | All            |
| POST   | /api/attendance/checkout   | All            |
| GET    | /api/attendance            | Admin, Manager |
| GET    | /api/attendance/today      | Admin, Manager |
| GET    | /api/attendance/my         | All            |
| GET    | /api/attendance/status     | All            |

### Leaves
| Method | Endpoint                    | Access         |
|--------|-----------------------------|----------------|
| POST   | /api/leaves                 | All            |
| GET    | /api/leaves                 | All (filtered) |
| GET    | /api/leaves/:id             | Owner or Admin |
| PATCH  | /api/leaves/:id/review      | Admin, Manager |
| PATCH  | /api/leaves/:id/cancel      | Owner          |

---

## 🏗️ Key Engineering Decisions

### Concurrency — Shift Overlap Prevention
MongoDB sessions + transactions ensure two simultaneous requests can't both create an overlapping shift:
```js
const session = await mongoose.startSession();
session.startTransaction();
// check overlap + create in same transaction
await session.commitTransaction();
```

### Idempotency — Attendance Check-in
`findOneAndUpdate` with `$setOnInsert` + a unique `idempotency_key` prevents duplicate check-ins even with repeated requests.

### Performance
- MongoDB compound indexes on all commonly queried fields
- Server-side pagination on all list endpoints
- `Promise.all` for parallel queries (avoids N+1)
- Axios request deduplication with AbortController

### Security
- `helmet` for HTTP security headers
- `express-rate-limit` (200 req/15min global, 20 req/15min auth)
- `express-mongo-sanitize` prevents NoSQL injection
- `httpOnly` cookies for refresh tokens
- Access tokens in memory (not localStorage)

---

## 📬 Postman Collection

Import this collection for API testing. Set these variables:
- `baseUrl`: `http://localhost:5000`
- `accessToken`: *(auto-filled after login)*

**Quick test flow:**
1. `POST /api/auth/login` → copy `accessToken`
2. Add `Authorization: Bearer {{accessToken}}` header
3. `GET /api/dashboard/stats`
4. `POST /api/attendance/checkin`
5. `POST /api/attendance/checkout`
6. `GET /api/shifts/calendar`

---

## 🐳 Docker (Bonus)

```yaml
# docker-compose.yml (add to project root)
version: '3.8'
services:
  mongo:
    image: mongo:7
    ports: ["27017:27017"]
    volumes: [mongo_data:/data/db]

  backend:
    build: ./backend
    ports: ["5000:5000"]
    environment:
      MONGO_URI: mongodb://mongo:27017/shift_scheduling
    depends_on: [mongo]

  frontend:
    build: ./frontend
    ports: ["5173:80"]
    depends_on: [backend]

volumes:
  mongo_data:
```

```bash
docker-compose up --build
```
