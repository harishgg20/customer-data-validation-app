import firebase_admin
from firebase_admin import credentials, firestore
import os
import uuid
import random
from datetime import datetime, timedelta

# Update with your service account path
CRED_PATH = "./service_account.json"

if not os.path.exists(CRED_PATH):
    print(f"Error: {CRED_PATH} not found. Please provide service account JSON.")
    exit(1)

cred = credentials.Certificate(CRED_PATH)
firebase_admin.initialize_app(cred)
db = firestore.client()

DEMO_JOB_ID = "DEMO_JOB_001"

def seed_demo_job():
    print(f"Seeding job {DEMO_JOB_ID}...")
    
    job_ref = db.collection("analyses").document(DEMO_JOB_ID)
    
    past_date = datetime.now() - timedelta(days=2)
    
    job_data = {
        "job_id": DEMO_JOB_ID,
        "status": "done",
        "file_name": "sample_transactions.csv",
        "file_size_kb": 48,
        "file_extension": "csv",
        "uploaded_at": past_date,
        "completed_at": past_date + timedelta(minutes=5),
        "total_records": 120,
        "column_map": {
            "cust_id": "identifier",
            "name": "name",
            "email_addr": "email",
            "country_name": "country",
            "txn_amount": "amount",
            "txn_date": "date"
        },
        "detected_fields": ["identifier", "name", "email", "country", "amount", "date"],
        "detected_currency": "USD",
        "duplicates_removed": 3,
        "missing_fields_count": 5,
        "invalid_format_count": 4,
        "duplicates_found": 3,
        "total_errors_found": 12,
        "fatf_grey_count": 8,
        "fatf_black_count": 2,
        "ofac_country_count": 3,
        "ofac_name_confirmed_count": 1,
        "ofac_name_possible_count": 2,
        "risk_low": 74,
        "risk_medium": 31,
        "risk_high": 15,
        "compliance_checked": True,
        "ai_used": True,
        "processing_progress": 100,
        "risk_rules_used": [
            "High transaction amount (top 10%): +35 points",
            "FATF grey list country: +25 points",
            "FATF black list country: +50 points",
            "OFAC sanctioned country: +45 points",
            "OFAC name match confirmed: +60 points",
            "Invalid email format: +20 points"
        ]
    }
    
    job_ref.set(job_data)
    
    # Seed Customers
    print("Seeding 120 customer records...")
    batch = db.batch()
    
    countries = ["USA", "UK", "Canada", "Germany", "France", "Japan", "India", "Iran", "Nigeria", "Russia", "North Korea"]
    
    for i in range(120):
        # Create a mix of risks
        label = "Low"
        score = random.randint(5, 25)
        country = random.choice(countries[:7])
        fatf_level = None
        ofac_country = False
        ofac_conf = 0
        rules = []

        # High risk scenarios
        if i < 15:
            label = "High"
            score = random.randint(75, 95)
            if i < 5: 
                country = "North Korea"
                fatf_level = "black"
                rules = ["FATF black list country"]
            elif i < 10:
                country = "Russia"
                ofac_country = True
                rules = ["OFAC sanctioned country"]
            else:
                ofac_conf = 92
                rules = ["OFAC name match confirmed"]
        
        # Medium risk scenarios
        elif i < 46:
            label = "Medium"
            score = random.randint(35, 55)
            if i < 25:
                country = "Nigeria"
                fatf_level = "grey"
                rules = ["FATF grey list country"]
            else:
                rules = ["High transaction amount (top 10%)"]

        customer = {
            "cust_id": f"CUST_{1000+i}",
            "name": f"Customer {i+1}",
            "email_addr": f"user{i+1}@example.com",
            "country_name": country,
            "txn_amount": random.randint(100, 50000),
            "txn_date": (past_date - timedelta(days=random.randint(0, 30))).strftime("%Y-%m-%d"),
            "risk_score": score,
            "risk_label": label,
            "fatf_level": fatf_level,
            "ofac_country_flag": ofac_country,
            "ofac_confidence": ofac_conf,
            "risk_rules_triggered": rules,
            "compliance_points": min(score, 60) # Simulated
        }
        
        doc_ref = job_ref.collection("customers").document(str(i))
        batch.set(doc_ref, customer)
        
        if (i + 1) % 50 == 0:
            batch.commit()
            batch = db.batch()
            
    batch.commit()
    
    # Seed Errors
    print("Seeding demo validation errors...")
    error_ref = job_ref.collection("errors")
    demo_errors = [
        {"row_number": 4, "field_name": "email_addr", "error_type": "invalid_format", "original_value": "user4_at_gmail.com", "severity": "warning"},
        {"row_number": 12, "field_name": "txn_amount", "error_type": "invalid_format", "original_value": "TEN THOUSAND", "severity": "error"},
        {"row_number": 25, "field_name": "country_name", "error_type": "missing", "original_value": "", "severity": "error"},
        {"row_number": 45, "field_name": "Full Row", "error_type": "duplicate", "original_value": "N/A", "severity": "warning"}
    ]
    
    for err in demo_errors:
        error_ref.add(err)
        
    print("Done!")

if __name__ == "__main__":
    seed_demo_job()
