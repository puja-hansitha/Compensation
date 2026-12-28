# Digital Compensation Form

A web application that replaces the paper-based compensation form students submit when attending an external event and need attendance marked. Students apply online, staff approve in a defined order, and the class teacher marks attendance from the approved list.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Setup](#setup)
- [Running the Application](#running-the-application)
- [Documentation](#documentation)
- [Contributing](#contributing)

---

## Overview

The current paper process requires students to physically find each signatory, hand over a form, and wait — with no visibility into where the request stands and no audit trail. This system replaces that with an online workflow:

> **Student submits → Activity in-charge approves → Year in-charge / HOD approves → Class teacher marks attendance**

---

## Features

- Role-based dashboards for Students, Activity In-charge, Year In-charge, HOD, Class Teacher, and Admin
- Two-stage approval workflow with automatic status tracking
- Participant management — one request covers an entire team
- Class teachers see only their own students' approved lists
- Full audit trail of who approved what and when
- Search and filter past requests by date, event, or roll number
- Resubmission flow for rejected requests

---

## Tech Stack

| Layer     | Technology          |
|-----------|---------------------|
| Frontend  | React               |
| Backend   | Node.js + Express   |
| Database  | MySQL               |

---

## Project Structure

```
Compensation/
├── client/                 # React frontend
│   ├── public/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── services/       # API call wrappers
│       └── App.jsx
├── server/                 # Node.js + Express backend
│   ├── config/             # DB connection, env config
│   ├── controllers/
│   ├── middleware/         # Auth, role checks
│   ├── models/
│   ├── routes/
│   └── index.js
├── db/
│   ├── schema.sql          # Table definitions
│   └── seed.sql            # Sample data
├── docs/                   # Project documentation
│   ├── architecture.md
│   ├── database.md
│   ├── api.md
│   └── workflow.md
├── .gitignore
├── .env.example
└── README.md
```

---

## Prerequisites

- Node.js >= 18.x
- npm >= 9.x
- MySQL >= 8.x

---

## Setup

### 1. Clone the repository

```bash
git clone https://github.com/puja-hansitha/Compensation.git
cd Compensation
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` and fill in:

```env
# Server
PORT=5000
NODE_ENV=development

# Database
DB_HOST=localhost
DB_PORT=3306
DB_NAME=compensation_db
DB_USER=your_db_user
DB_PASSWORD=your_db_password

# Auth
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
```

### 3. Set up the database

```bash
mysql -u your_db_user -p < db/schema.sql
mysql -u your_db_user -p compensation_db < db/seed.sql
```

### 4. Install dependencies

```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

---

## Running the Application

### Development

```bash
# Start the backend (from /server)
npm run dev

# Start the frontend (from /client)
npm run dev
```

The backend runs on `http://localhost:5000` and the frontend on `http://localhost:5173` by default.

### Production

```bash
# Build the frontend
cd client && npm run build

# Start the backend (serves the built frontend too)
cd ../server && npm start
```

---

## Documentation

| Document | Description |
|----------|-------------|
| [Architecture](docs/architecture.md) | System layers, component diagram, data flow |
| [Database](docs/database.md) | Full schema, table descriptions, ER relationships |
| [API Reference](docs/api.md) | All endpoints, request/response formats, auth |
| [Workflow](docs/workflow.md) | Approval flow, role capabilities, status transitions |

---

## Scope

**In scope (v1):** Login, request submission, two-stage approval, attendance marking, request history, user management.

**Out of scope (v1):** Integration with the college attendance system, mobile app, biometric checks.

---

## Contributing

1. Fork the repository and create a feature branch (`git checkout -b feature/your-feature`).
2. Follow the existing code style and folder structure.
3. Write or update documentation in `docs/` if your change affects the API, schema, or workflow.
4. Open a pull request with a clear description of what changed and why.

---

## Future Enhancements

- Email notifications at each stage
- PDF copy of the approved form with a QR code
- Event coordinator attendance confirmation
- Reports by department, year, and event
