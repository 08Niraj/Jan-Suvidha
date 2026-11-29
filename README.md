# JanSuno – AI-Powered Civic Complaint Management Platform

## Project Overview

JanSuno is a full-stack civic complaint reporting and tracking web application built with **JavaScript** (React, Vite, Tailwind CSS, Node.js, Express, and MongoDB).

- **Citizens** can report local civic issues (potholes, garbage, drainage, streetlights, water leakage, illegal banners, etc.) using multilingual voice input, camera capture, and GPS location. Captured photos are analysed by Vision AI (Groq `qwen/qwen3.8-27b` with manual fallback), automatically routed to the appropriate municipal department, and trackable through a voice/text Status Assistant powered by Sarvam AI and Groq.
- **Corporation Staff** can log in to a department-scoped dashboard to view assigned complaints, filter by status/category/date, inspect photo evidence and GPS coordinates, and update complaint statuses with explanations and full audit history.
- **UI Languages:** Supports instant switching between **English**, **Hindi (हिन्दी)**, and **Marathi (मराठी)**.

---

## Local Configuration

### Prerequisites
- Node.js 18+
- MongoDB running locally on port `27017`

### 1. Environment Variables
Create `backend/.env` from `backend/.env.example`:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/jansuno
JWT_SECRET=your_jwt_secret_here
JWT_EXPIRES_IN=7d
VISION_API_KEY=
VISION_API_URL=https://api.groq.com/openai/v1
VISION_MODEL=qwen/qwen3.8-27b
SARVAM_API_KEY=
SARVAM_STT_MODEL=saaras:v3
SARVAM_TTS_MODEL=bulbul:v1
MAX_IMAGE_SIZE=5242880
UPLOAD_DIR=uploads
```

> **Note:** `VISION_API_KEY` (Groq) and `SARVAM_API_KEY` (Sarvam AI) are optional. The app remains functional with manual category selection and text/browser fallback.

### 2. Install & Run Locally

**Backend (Terminal 1):**
```bash
cd backend
npm install
npm run dev
```
Runs on `http://localhost:5000`.

**Frontend (Terminal 2):**
```bash
cd frontend
npm install
npm run dev
```
Runs on `http://localhost:3000`.

---

## Docker Configuration

The repository includes `docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile`, and `frontend/nginx.conf` (which serves the React build on port `5173` and proxies `/api/` and `/uploads/` to the backend).

### Start with Docker
From the `jansuno/` root directory:

```bash
docker compose up -d --build
```

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000`
- **MongoDB:** `jansuno-mongo` (persisted via `mongo_data` volume)

### Stop Containers
```bash
docker compose down
```

---

## Seeding the Database

Seeding creates the demonstration corporation (**Pune Municipal Corporation**), 12 municipal departments, staff accounts, a demo citizen account, and 5 sample complaints.

### Local Seeding
```bash
cd backend
npm run seed
```

### Docker Seeding
```bash
docker exec jansuno-backend npm run seed
```

### Demo Login Credentials

| Role | Phone | Password |
| --- | --- | --- |
| Citizen (`Demo Citizen`) | `9999999999` | `citizen123` |
| Roads Department Staff | `9000000001` | `staff123` |
| Solid Waste Management Staff | `9000000002` | `staff123` |
| Other Departments (`03`–`12`) | `9000000003` – `9000000012` | `staff123` |
