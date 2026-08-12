# SHOPIT — AI-Powered Return Fraud Detection E-Commerce Platform

## Overview
SHOPIT is a full-stack e-commerce application that detects and prevents return-abuse fraud (wardrobing, bracket buying, multi-account abuse) using an AI-driven trust score, dynamic return policies, and a retailer analytics dashboard. It includes a voice assistant for hands-free navigation.

## Tech Stack
- **Frontend**: React + Vite + Tailwind CSS v4 + Recharts
- **Backend**: FastAPI (Python) + SQLAlchemy ORM
- **Database**: SQLite
- **ML Engine**: scikit-learn (IsolationForest) + rule-based scoring hybrid
- **Voice**: Web Speech API (SpeechRecognition + SpeechSynthesis)
- **Auth**: JWT-based with `customer` and `retailer` roles

## Project Structure
```
/shopit
  /frontend    → React app (Vite + Tailwind CSS v4)
  /backend     → FastAPI app
  /ml          → Scoring engine, feature engineering
  /database    → SQLite file + seed script
  README.md    → This file
```

## Quick Start

### 1. Backend Setup
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```
The server will start at `http://localhost:8000`. On first run, the database is automatically created and seeded.

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
The app will start at `http://localhost:5173`.

## Retailer Login Credentials
| Email | Password |
|-------|----------|
| `retailer@shopit.com` | `retailer123` |

## Customer Accounts
No customer accounts are pre-seeded. Register a new account through the app to start shopping.

## Voice Assistant
The voice assistant uses the **Web Speech API**, which is fully supported in:
- ✅ Google Chrome
- ✅ Microsoft Edge
- ⚠️ Safari (partial support)
- ❌ Firefox (not supported)

Click the floating microphone button on any page to activate voice commands.

### Customer Voice Commands
- "Show me shoes" / "Search for electronics"
- "Go to my orders"
- "Add this to cart"
- "What's my score?"
- "Return my last order because it doesn't fit"
- "Read this product description"

### Retailer Voice Commands
- "Show high risk customers"
- "Download report for [customer name]"
- "Block this customer"
- "Go to returns"

## Trust Score System
- New customers start at **100** with "New Customer" label
- After 3 orders, tier labels activate based on score:
  - 80–100 → **Trusted** (full return policy)
  - 50–79 → **Standard** (slightly restricted)
  - 25–49 → **Watch** (shortened window + fees)
  - 0–24 → **High Risk** (final sale / store credit only)

## API Documentation
Once the backend is running, visit `http://localhost:8000/docs` for the interactive Swagger documentation.
