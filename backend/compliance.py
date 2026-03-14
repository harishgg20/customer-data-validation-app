import os
import json
import pandas as pd
from rapidfuzz import process, fuzz

# Load data files
DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data')

def load_json(filename):
    path = os.path.join(DATA_DIR, filename)
    if os.path.exists(path):
        try:
            with open(path, 'r') as f:
                return json.load(f)
        except:
            return {}
    return {}

# Load lists
fatf_data = load_json('fatf_lists.json')
ofac_data = load_json('ofac_sanctioned.json')
sdn_data = load_json('sdn_list.json')

FATF_BLACK = [c.title() for c in (fatf_data.get('black_list') or ["North Korea", "Iran", "Myanmar"])]
FATF_GREY = [c.title() for c in (fatf_data.get('grey_list') or ["Syria", "Yemen", "Pakistan", "Nigeria", "South Africa", "Haiti", "Philippines", "Vietnam", "Cameroon", "Ethiopia", "Kenya", "Mozambique", "Tanzania", "Senegal", "South Sudan"])]
OFAC_SANCTIONED = [c.title() for c in (ofac_data.get('sanctioned_countries') or ["Cuba", "Russia", "Venezuela", "Belarus", "Iran", "North Korea", "Syria"])]
SDN_NAMES = sdn_data.get('sdn_names') or [
  "Kim Jong Un", "Bashar Al Assad", "Ali Khamenei",
  "Alexander Lukashenko", "Nicolas Maduro", "Vladimir Putin",
  "Min Aung Hlaing", "Ebrahim Raisi", "Ismail Haniyeh",
  "Hassan Nasrallah"
]

def calculate_compliance(row, country_col, name_col):
    """
    Calculates compliance points based on FATF and OFAC lists.
    - FATF Black: +50
    - FATF Grey: +25
    - OFAC Sanctioned Country: +45
    - OFAC SDN Confirmed (85%+): +60
    - OFAC SDN Possible (70-84%): +30
    """
    res = {
        "fatf_flag": False, 
        "fatf_level": None, 
        "fatf_points": 0,
        "ofac_country_flag": False, 
        "ofac_country_points": 0,
        "ofac_name_flag": False, 
        "ofac_name_matched": None, 
        "ofac_confidence": 0, 
        "ofac_name_points": 0,
        "compliance_points": 0
    }
    
    # 1. Country Checks
    if country_col and pd.notnull(row.get(country_col)):
        country = str(row[country_col]).strip().title()
        if country in FATF_BLACK:
            res["fatf_flag"], res["fatf_level"], res["fatf_points"] = True, "black", 50
        elif country in FATF_GREY:
            res["fatf_flag"], res["fatf_level"], res["fatf_points"] = True, "grey", 25
            
        if country in OFAC_SANCTIONED:
            res["ofac_country_flag"], res["ofac_country_points"] = True, 45
            
    # 2. Name Checks
    if name_col and pd.notnull(row.get(name_col)):
        name = str(row[name_col]).strip()
        match = process.extractOne(name, SDN_NAMES, scorer=fuzz.ratio)
        if match:
            matched_name, confidence, _ = match
            res["ofac_name_matched"] = matched_name
            res["ofac_confidence"] = confidence
            if confidence >= 85:
                res["ofac_name_flag"], res["ofac_name_points"] = True, 60
            elif confidence >= 70:
                res["ofac_name_flag"], res["ofac_name_points"] = True, 30

    # Highest single compliance value, capped at 100
    res["compliance_points"] = min(max(res["fatf_points"], res["ofac_country_points"], res["ofac_name_points"]), 100)
    return res
