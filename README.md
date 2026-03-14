# KYC Risk Analyser

Open portfolio project — no login required.

## ✨ Key Features
- **AI-Driven Data Analysis**: Automated column detection and risk rule generation using Claude 3 Haiku for high accuracy and flexibility.
- **Precision Compliance Matching**: Integrated FATF watchlists (Oct 2024) and OFAC SDN matching with fuzzy logic for robust screening.
- **Dynamic Risk Visibility**: Detailed record-level transparency explaining rule triggers and compliance matches.
- **Professional Excel Reporting**: Downloadable reports featuring conditional formatting for instant risk prioritization.
- **Real-time UX**: Live progress tracking via Firebase onSnapshot and seamless async processing.
- **Data Quality Safeguard**: Integrated validation error logs to highlight missing or inconsistent data at a glance.
- **Privacy Warning Banner**: Persistent warning for demonstration environments to protect user PII.

## Tech Stack
- **Frontend**: React, Tailwind CSS, Framer Motion, Lucide Icons, Firebase Web SDK.
- **Backend**: Python (FastAPI), Pandas, OpenPyXL, RapidFuzz, Anthropic Claude API.
- **Infrastructure**: Firebase Firestore, Firebase Storage.

## Compliance Disclaimer
This tool is for portfolio and educational purposes only. Compliance data is based on FATF (Oct 2024) and a demo OFAC SDN subset. For regulatory use, always verify against official sources: [fatf-gafi.org](https://www.fatf-gafi.org) and [treasury.gov/ofac](https://www.treasury.gov/ofac).

## Getting Started

### Local Development
1. **Clone the repo.**
2. **Backend**:
   - `cd backend`
   - `pip install -r requirements.txt`
   - Create `.env` from `.env.example`.
   - Add `service_account.json` for Firebase.
   - `python main.py`
3. **Frontend**:
   - `cd frontend`
   - `npm install`
   - Create `.env` from `.env.example`.
   - `npm start`

### Try It
Click **"Try with sample data"** on the home page — no file upload needed.
