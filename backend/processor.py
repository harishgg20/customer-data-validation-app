import pandas as pd
import numpy as np
import json
import re
import os
import anthropic

FALLBACK_COLUMN_KEYWORDS = {
    "identifier": ["id", "customer_id", "cust", "ref", "number", "code"],
    "name": ["name", "full_name", "customer_name", "entity", "person"],
    "email": ["email", "mail", "e-mail", "emailid"],
    "phone": ["phone", "mobile", "contact", "tel", "cell"],
    "country": ["country", "nation", "location", "geography", "region"],
    "amount": ["amount", "value", "sum", "total", "price", "revenue", "txn_amt"],
    "date": ["date", "time", "timestamp", "created", "updated", "dob"],
    "id_number": ["pan", "ssn", "passport", "national_id", "aadhar", "aadhaar", "nid"]
}

DEFAULT_RISK_RULES_FALLBACK = [
    {"field": "amount", "condition": "top_10", "points": 35, "description": "High transaction amount (top 10%)"},
    {"field": "email", "condition": "invalid", "points": 20, "description": "Invalid email format"},
    {"field": "date", "condition": "invalid_age", "points": 15, "description": "Future date or >10 years old"},
    {"field": "id_number", "condition": "invalid", "points": 25, "description": "Invalid ID number format"}
]

def read_uploaded_file(file_path):
    extension = file_path.split(".")[-1].lower()
    if extension in ["xlsx", "xls"]:
        return pd.read_excel(file_path, engine="openpyxl")
    
    encodings = ["utf-8", "utf-8-sig", "latin-1", "cp1252", "iso-8859-1"]
    for encoding in encodings:
        try:
            return pd.read_csv(file_path, encoding=encoding)
        except:
            continue
    raise ValueError("Could not read file encoding. Please save it as UTF-8 encoded CSV.")

def safe_parse_claude_json(text):
    cleaned = re.sub(r"```json|```", "", text).strip()
    try:
        data = json.loads(cleaned)
        return data if isinstance(data, (dict, list)) else None
    except:
        return None

async def detect_columns_with_ai(df, anthropic_client=None):
    column_names = list(df.columns)
    # SAMPLE ONLY FIRST 20 ROWS FOR DETECTION
    sample_rows = df.head(20).to_dict(orient="records")
    
    if not anthropic_client:
        return fallback_column_detection(column_names), False, "Anthropic API key missing"

    prompt = f"""Identify columns for KYC Risk Analysis. 
    Map to: identifier, name, email, phone, country, amount, date, id_number.
    Columns: {column_names}
    Sample Data (first 20): {json.dumps(sample_rows)}
    Return ONLY JSON: {{"original_name": "mapped_type"}}"""
    
    try:
        response = anthropic_client.messages.create(
            model="claude-3-haiku-20240307",
            max_tokens=600,
            messages=[{"role": "user", "content": prompt}]
        )
        mapping = safe_parse_claude_json(response.content[0].text)
        if mapping: return mapping, True, None
        return fallback_column_detection(column_names), False, "Invalid AI response"
    except Exception as e:
        return fallback_column_detection(column_names), False, str(e)

def fallback_column_detection(columns):
    mapping = {}
    for col in columns:
        col_lower = col.lower()
        mapping[col] = "other"
        for type_name, keywords in FALLBACK_COLUMN_KEYWORDS.items():
            if any(k in col_lower for k in keywords):
                mapping[col] = type_name
                break
    return mapping

def validate_data(df, column_map):
    errors = []
    email_regex = re.compile(r"[^@]+@[^@]+\.[^@]+")
    
    for idx, row in df.iterrows():
        row_num = idx + 1
        for col, col_type in column_map.items():
            val = row.get(col)
            if pd.isnull(val) or str(val).strip() == "":
                errors.append({"row_number": row_num, "field_name": col, "error_type": "missing", "severity": "error"})
                continue
            
            val_str = str(val).strip()
            if col_type == "email" and not email_regex.match(val_str):
                errors.append({"row_number": row_num, "field_name": col, "error_type": "invalid_format", "original_value": val_str, "severity": "warning"})
            elif col_type == "amount":
                try: float(val_str.replace(",", ""))
                except: errors.append({"row_number": row_num, "field_name": col, "error_type": "invalid_format", "original_value": val_str, "severity": "error"})

    duplicates = df.duplicated()
    for idx, is_dup in duplicates.items():
        if is_dup: errors.append({"row_number": idx + 1, "field_name": "Full Row", "error_type": "duplicate", "severity": "warning"})
            
    return errors

def format_currency(val, currency="UNKNOWN"):
    try:
        amount = float(str(val).replace(",", ""))
        if currency == "INR":
            # Simple Indian comma system logic
            s = f"{amount:,.2f}"
            parts = s.split(".")
            integer = parts[0].replace(",", "")
            if len(integer) > 3:
                last_three = integer[-3:]
                remaining = integer[:-3]
                integer = re.sub(r"(\d+?)(?=(\d\d)+$)", r"\1,", remaining) + "," + last_three
            return f"\u20B9{integer}.{parts[1]}"
        elif currency == "USD": return f"${amount:,.2f}"
        elif currency == "EUR": return f"\u20AC{amount:,.2f}"
        elif currency == "GBP": return f"\u00A3{amount:,.2f}"
        return f"{amount:,.2f}"
    except:
        return str(val)

async def generate_risk_rules(df, column_map, anthropic_client=None):
    if not anthropic_client: return DEFAULT_RISK_RULES_FALLBACK
    
    # SAMPLE ONLY FIRST 50 ROWS FOR RISK RULES
    sample = df.head(50).to_dict(orient="records")
    
    prompt = f"""Define 5 KYC risk rules for this data: {json.dumps(sample)}.
    Rules must use fields from: {list(column_map.keys())}.
    Return JSON list: [{{"field": "name", "condition": "gt/lt/eq/in", "value": "val", "points": int, "description": "str"}}]"""
    
    try:
        response = anthropic_client.messages.create(
            model="claude-3-haiku-20240307",
            max_tokens=1000,
            messages=[{"role": "user", "content": prompt}]
        )
        rules = safe_parse_claude_json(response.content[0].text)
        return rules if rules else DEFAULT_RISK_RULES_FALLBACK
    except:
        return DEFAULT_RISK_RULES_FALLBACK

def apply_risk_scoring(row, rules, column_map, compliance_pts, amount_avg=0, amount_std=0):
    score = compliance_pts
    rules_applied = []
    
    for rule in rules:
        field = rule.get("field")
        if field in row:
            val = row[field]
            condition = rule.get("condition")
            target_val = rule.get("value")
            points = rule.get("points", 0)
            
            # Improved evaluation logic
            triggered = False
            try:
                if condition == "gt": triggered = float(val) > float(target_val)
                elif condition == "lt": triggered = float(val) < float(target_val)
                elif condition == "eq": triggered = str(val).lower() == str(target_val).lower()
                elif condition == "in": triggered = str(val).lower() in [v.strip().lower() for v in str(target_val).split(",")]
                elif condition == "top_10" and amount_avg > 0: 
                    triggered = float(val) > (amount_avg + 1.28 * amount_std) # Approx top 10%
            except:
                pass
            
            if triggered:
                score += points
                rules_applied.append(rule.get("description"))

    final_score = min(score, 100)
    label = "Low"
    if final_score > 60: label = "High"
    elif final_score > 30: label = "Medium"
    
    return final_score, label, rules_applied
