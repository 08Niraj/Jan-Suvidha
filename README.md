# JanSuno – AI-Powered Civic Complaint Management Platform

JanSuno is a responsive, JavaScript-only civic complaint reporting and tracking web application built with React, Vite, Tailwind CSS, Node.js, Express, and MongoDB.

## Features

- **Citizen Portal (Mobile-First):**
  - Voice-first complaint description using browser SpeechRecognition (with text fallback)
  - Camera capture using `MediaDevices.getUserMedia` with voice commands (`"Open camera"`, `"Take photo"`) and file upload fallback
  - Automatic GPS location capture via Geolocation API
  - AI-assisted image categorisation (configurable Vision API, with manual category fallback)
  - Automatic routing to the appropriate municipal department
  - Conversational Status Assistant ("Ask JanSuno") backed by live MongoDB data and text-to-speech

- **Corporation Staff Dashboard (Desktop-Friendly):**
  - Department-scoped complaint statistics and filtering (status, category, date range)
  - Detailed complaint view with photo evidence, citizen contact, GPS coordinates, and AI summary
  - Status updates (`PENDING_VERIFICATION`, `IN_PROCESS`, `RESOLVED`, `REJECTED`) with mandatory explanations for resolved/rejected cases and full audit history

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS v4, React Router DOM, Axios, Lucide React
- **Backend:** Node.js (ES Modules), Express, Mongoose, JWT, bcryptjs, Multer, Helmet, Express Rate Limit
- **AI (Optional / Configurable):** Google Gemini Vision API, Sarvam AI (Indian-language STT/TTS/Translation)

## Prerequisites

- Node.js 18+
- MongoDB (local instance or MongoDB Atlas connection string)

## Setup Instructions

### 1. Backend Setup

```bash
cd jansuno/backend
npm install
```

Copy `.env.example` to `.env` (a default `.env` is already included for local development) and update `MONGO_URI`, `JWT_SECRET`, and optional AI keys (`VISION_API_KEY`, `SARVAM_API_KEY`).

> **Note:** The app is fully functional even without AI API keys — citizens can select categories manually and use browser speech recognition / text input.

### 2. Seed Demo Data

```bash
cd jansuno/backend
npm run seed
```

### 3. Start Backend Server

```bash
cd jansuno/backend
npm run dev
```

### 4. Frontend Setup & Start

In a separate terminal:

```bash
cd jansuno/frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Demo Credentials (after running `npm run seed`)

| Role | Phone | Password | Notes |
| --- | --- | --- | --- |
| Citizen | `9999999999` | `citizen123` | Has 5 sample complaints |
| Roads Dept Staff | `9000000001` | `staff123` | Pune Municipal Corporation |
| Solid Waste Staff | `9000000002` | `staff123` | Pune Municipal Corporation |
| Other Departments | `9000000003` – `9000000012` | `staff123` | One per department |
