import os
import uuid
import json
import pandas as pd
import numpy as np
from datetime import datetime
from typing import List, Optional
from fastapi import FastAPI, BackgroundTasks, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
import firebase_admin
from firebase_admin import credentials, firestore, storage
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
import anthropic
from dotenv import load_dotenv

from compliance import calculate_compliance
from processor import (
    read_uploaded_file, 
    detect_columns_with_ai, 
    validate_data, 
    generate_risk_rules, 
    apply_risk_scoring,
    format_currency
)

load_dotenv()

# Configuration
FIREBASE_KEY_PATH = os.getenv("FIREBASE_SERVICE_ACCOUNT_PATH", "./service_account.json")
BUCKET_NAME = os.getenv("FIREBASE_STORAGE_BUCKET")
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY")
PORT = int(os.getenv("PORT", 8000))

# Initialize Firebase
try:
    if os.path.exists(FIREBASE_KEY_PATH):
        cred = credentials.Certificate(FIREBASE_KEY_PATH)
        firebase_admin.initialize_app(cred, {'storageBucket': BUCKET_NAME})
    else:
        # Fallback for environments with env vars instead of file
        firebase_admin.initialize_app(options={'storageBucket': BUCKET_NAME})
    db = firestore.client()
    bucket = storage.bucket()
except Exception as e:
    print(f"Firebase initialization failed: {e}")
    db = None
    bucket = None

anthropic_client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY) if ANTHROPIC_API_KEY else None

# FastAPI Setup
limiter = Limiter(key_func=get_remote_address)
app = FastAPI(title="KYC Risk Analyser API")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "https://your-deployed-frontend.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["*"],
)

async def run_pipeline(job_id: str, storage_path: str):
    tmp_path = f"/tmp/{job_id}.tmp"
    report_tmp_path = f"/tmp/{job_id}_report.xlsx"
    
    try:
        # 1. DOWNLOAD
        blob = bucket.blob(storage_path)
        blob.download_to_filename(tmp_path)
        
        df = read_uploaded_file(tmp_path)
        total_records = len(df)
        db.collection("analyses").document(job_id).update({"total_records": total_records})

        # 2. AI COLUMN DETECTION (Sampled in processor.py)
        db.collection("analyses").document(job_id).update({"status": "detecting_columns"})
        column_map, ai_used, fallback_reason = await detect_columns_with_ai(df, anthropic_client)
        detected_fields = list(set(column_map.values()))
        
        # Detect Currency (Simulated or AI based on Amount prefix)
        detected_currency = "USD" # Default
        amount_col = next((c for c, t in column_map.items() if t == "amount"), None)
        if amount_col:
            first_val = str(df[amount_col].iloc[0]) if not df[amount_col].empty else ""
            if "₹" in first_val or "INR" in first_val: detected_currency = "INR"
            elif "€" in first_val: detected_currency = "EUR"
            elif "£" in first_val: detected_currency = "GBP"

        db.collection("analyses").document(job_id).update({
            "column_map": column_map,
            "detected_fields": detected_fields,
            "ai_used": ai_used,
            "fallback_reason": fallback_reason,
            "detected_currency": detected_currency
        })

        # 3. VALIDATION
        db.collection("analyses").document(job_id).update({"status": "validating"})
        errors = validate_data(df, column_map)
        
        error_counts = {"missing": 0, "invalid_format": 0, "duplicate": 0}
        for i, error in enumerate(errors[:1000]): # Cap error logs
            db.collection("analyses").document(job_id).collection("errors").add(error)
            error_counts[error.get("error_type", "missing")] += 1
            
        db.collection("analyses").document(job_id).update({
            "missing_fields_count": error_counts["missing"],
            "invalid_format_count": error_counts["invalid_format"],
            "duplicates_found": error_counts["duplicate"],
            "total_errors_found": len(errors)
        })

        # 4. CLEANING
        db.collection("analyses").document(job_id).update({"status": "cleaning"})
        df_clean = df.drop_duplicates().copy()
        for col in df_clean.columns:
            if df_clean[col].dtype == 'object':
                df_clean[col] = df_clean[col].str.strip()
        
        duplicates_removed = total_records - len(df_clean)
        db.collection("analyses").document(job_id).update({"duplicates_removed": duplicates_removed})

        # 5. RISK RULES (Sampled in processor.py)
        db.collection("analyses").document(job_id).update({"status": "scoring"})
        risk_rules = await generate_risk_rules(df_clean, column_map, anthropic_client)
        amount_avg = df_clean[amount_col].astype(float).mean() if amount_col else 0
        amount_std = df_clean[amount_col].astype(float).std() if amount_col else 0

        # 6. PROCESSING IN CHUNKS
        country_col = next((c for c, t in column_map.items() if t == "country"), None)
        name_col = next((c for c, t in column_map.items() if t == "name"), None)
        
        risk_counts = {"Low": 0, "Medium": 0, "High": 0}
        comp_summary = {
            "fatf_grey_count": 0, "fatf_black_count": 0, "ofac_country_count": 0,
            "ofac_name_confirmed_count": 0, "ofac_name_possible_count": 0
        }

        # Process and Write in Chunks
        chunk_size = 500
        for i in range(0, len(df_clean), chunk_size):
            chunk = df_clean.iloc[i:i+chunk_size]
            batch = db.batch()
            
            for idx, row in chunk.iterrows():
                # Compliance
                comp_res = calculate_compliance(row, country_col, name_col)
                if comp_res["fatf_level"] == "grey": comp_summary["fatf_grey_count"] += 1
                if comp_res["fatf_level"] == "black": comp_summary["fatf_black_count"] += 1
                if comp_res["ofac_country_flag"]: comp_summary["ofac_country_count"] += 1
                if comp_res["ofac_confidence"] >= 85: comp_summary["ofac_name_confirmed_count"] += 1
                elif comp_res["ofac_confidence"] >= 70: comp_summary["ofac_name_possible_count"] += 1
                
                # Risk Scoring
                score, label, rules = apply_risk_scoring(row, risk_rules, column_map, comp_res["compliance_points"], amount_avg, amount_std)
                risk_counts[label] += 1
                
                record = {
                    **row.to_dict(),
                    **comp_res,
                    "risk_score": score,
                    "risk_label": label,
                    "risk_rules_triggered": rules
                }
                
                doc_ref = db.collection("analyses").document(job_id).collection("customers").document(str(idx))
                batch.set(doc_ref, record)
                
            batch.commit()
            
            # Update Progress
            progress = int(((i + chunk_size) / len(df_clean)) * 100)
            db.collection("analyses").document(job_id).update({"processing_progress": min(progress, 100)})

        # 7. EXCEL REPORT
        db.collection("analyses").document(job_id).update({"status": "generating_report"})
        
        # Create Enhanced Excel Report
        with pd.ExcelWriter(report_tmp_path, engine='openpyxl') as writer:
            # Process records for report
            records_snapshot = db.collection("analyses").document(job_id).collection("customers").get()
            report_data = [d.to_dict() for d in records_snapshot]
            report_df = pd.DataFrame(report_data)
            
            # Reorder columns to put risk and compliance first
            core_cols = ['name', 'risk_score', 'risk_label', 'fatf_level', 'ofac_name_flag']
            other_cols = [c for c in report_df.columns if c not in core_cols and not c.startswith('ofac_') and not c.startswith('fatf_')]
            report_df = report_df[core_cols + other_cols]
            
            report_df.to_excel(writer, index=False, sheet_name='Risk Analysis')
            
            # Styling
            from openpyxl.styles import PatternFill, Font, Alignment
            from openpyxl.utils import get_column_letter
            
            workbook = writer.book
            worksheet = writer.sheets['Risk Analysis']
            
            # Header Styling
            header_fill = PatternFill(start_color="1E293B", end_color="1E293B", fill_type="solid")
            header_font = Font(color="FFFFFF", bold=True)
            
            for col in range(1, len(report_df.columns) + 1):
                cell = worksheet.cell(row=1, column=col)
                cell.fill = header_fill
                cell.font = header_font
                cell.alignment = Alignment(horizontal="center")
                # Auto-adjust width
                worksheet.column_dimensions[get_column_letter(col)].width = 20

            # Conditional Formatting for Risk Label
            risk_col_idx = core_cols.index('risk_label') + 1
            high_fill = PatternFill(start_color="FEE2E2", end_color="FEE2E2", fill_type="solid") # red-100
            med_fill = PatternFill(start_color="FEF3C7", end_color="FEF3C7", fill_type="solid")  # amber-100
            
            for row in range(2, len(report_df) + 2):
                risk_val = str(worksheet.cell(row=row, column=risk_col_idx).value)
                if risk_val == "High":
                    for col in range(1, len(report_df.columns) + 1):
                        worksheet.cell(row=row, column=col).fill = high_fill
                elif risk_val == "Medium":
                    for col in range(1, len(report_df.columns) + 1):
                        worksheet.cell(row=row, column=col).fill = med_fill
        
        blob_report = bucket.blob(f"reports/{job_id}/{job_id}_risk_report.xlsx")
        blob_report.upload_from_filename(report_tmp_path)
        blob_report.make_public()

        # 8. DONE
        db.collection("analyses").document(job_id).update({
            "status": "done",
            "compliance_checked": True if (country_col or name_col) else False,
            "risk_low": risk_counts["Low"],
            "risk_medium": risk_counts["Medium"],
            "risk_high": risk_counts["High"],
            "fatf_grey_count": comp_summary["fatf_grey_count"],
            "fatf_black_count": comp_summary["fatf_black_count"],
            "ofac_country_count": comp_summary["ofac_country_count"],
            "ofac_name_confirmed_count": comp_summary["ofac_name_confirmed_count"],
            "ofac_name_possible_count": comp_summary["ofac_name_possible_count"],
            "report_url": blob_report.public_url,
            "completed_at": firestore.SERVER_TIMESTAMP,
            "risk_rules_used": [r.get("description") for r in risk_rules] if risk_rules else []
        })

    except Exception as e:
        print(f"Pipeline failed: {e}")
        db.collection("analyses").document(job_id).update({
            "status": "failed",
            "error_message": str(e)
        })
    finally:
        if os.path.exists(tmp_path): os.remove(tmp_path)
        if os.path.exists(report_tmp_path): os.remove(report_tmp_path)

@app.post("/api/process")
async def process_request(request: Request, background_tasks: BackgroundTasks):
    data = await request.json()
    job_id = data.get("job_id")
    storage_path = data.get("storage_path")
    
    if not job_id or not storage_path:
        raise HTTPException(status_code=400, detail="Missing parameters")
        
    background_tasks.add_task(run_pipeline, job_id, storage_path)
    return {"status": "accepted"}

@app.get("/api/job/{job_id}")
async def get_job_status(job_id: str):
    doc = db.collection("analyses").document(job_id).get()
    if not doc.exists:
        raise HTTPException(status_code=404, detail="Job not found")
    return doc.to_dict()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=PORT)
