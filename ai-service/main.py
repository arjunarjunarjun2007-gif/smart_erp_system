import os
import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

app = FastAPI(
    title="Smart College ERP - AI & Machine Learning Microservice",
    description="Python FastAPI REST API for Academic Performance Prediction, Placement Employability, Attendance Analytics and Conversational NLP.",
    version="1.0.0"
)

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MODELS_DIR = os.path.join(os.path.dirname(__file__), 'models')
PERF_MODEL_PATH = os.path.join(MODELS_DIR, 'performance_rf_model.joblib')
PLACEMENT_MODEL_PATH = os.path.join(MODELS_DIR, 'placement_gb_model.joblib')

perf_model = None
placement_model = None

@app.on_event("startup")
def load_or_train_models():
    global perf_model, placement_model
    try:
        if not os.path.exists(PERF_MODEL_PATH) or not os.path.exists(PLACEMENT_MODEL_PATH):
            print("[AI Startup] AI model artifacts not found. Initiating on-the-fly training...")
            from train_models import generate_and_train_performance_model, generate_and_train_placement_model
            perf_model = generate_and_train_performance_model()
            placement_model = generate_and_train_placement_model()
        else:
            perf_model = joblib.load(PERF_MODEL_PATH)
            placement_model = joblib.load(PLACEMENT_MODEL_PATH)
            print("[OK] Pre-trained AI models loaded into memory successfully!")
    except Exception as e:
        print(f"[Warning] Model startup warning: {e}")

# Schemas
class PerformanceInput(BaseModel):
    cgpa: float = Field(..., ge=0.0, le=10.0, description="Cumulative Grade Point Average (0-10)")
    attendance: float = Field(..., ge=0.0, le=100.0, description="Overall Attendance Percentage (0-100)")
    internalAvg: float = Field(..., ge=0.0, le=100.0, description="Average Internal Assessment percentage")
    assignmentScore: float = Field(default=80.0, ge=0.0, le=100.0)
    arrears: int = Field(default=0, ge=0)
    semester: Optional[int] = Field(default=5)

class PlacementInput(BaseModel):
    cgpa: float = Field(..., ge=0.0, le=10.0)
    attendance: float = Field(..., ge=0.0, le=100.0)
    skillsCount: int = Field(default=3, ge=0)
    certifications: int = Field(default=1, ge=0)
    projects: int = Field(default=2, ge=0)
    aptitudeScore: float = Field(default=75.0, ge=0.0, le=100.0)
    commScore: float = Field(default=80.0, ge=0.0, le=100.0)
    internships: int = Field(default=0, ge=0)
    arrears: int = Field(default=0, ge=0)

@app.get("/")
def root():
    return {
        "service": "Smart College ERP AI Service",
        "status": "online",
        "endpoints": ["/predict/performance", "/predict/placement", "/analytics/attendance", "/health"]
    }

@app.get("/health")
def health():
    return {
        "status": "healthy",
        "modelsLoaded": {
            "performance": perf_model is not None,
            "placement": placement_model is not None
        }
    }

@app.post("/predict/performance")
def predict_performance(data: PerformanceInput):
    try:
        # Prepare input features
        input_data = pd.DataFrame([{
            'cgpa': data.cgpa,
            'attendance': data.attendance,
            'internalAvg': data.internalAvg,
            'assignmentScore': data.assignmentScore,
            'arrears': data.arrears
        }])

        if perf_model:
            predicted_category = perf_model.predict(input_data)[0]
            probabilities = perf_model.predict_proba(input_data)[0]
            class_idx = list(perf_model.classes_).index(predicted_category)
            confidence = float(probabilities[class_idx])
        else:
            # Fallback algorithmic prediction
            score = (data.cgpa / 10) * 35 + (data.attendance / 100) * 25 + (data.internalAvg / 100) * 25 + (data.assignmentScore / 100) * 15 - (data.arrears * 8)
            if score >= 82 and data.arrears == 0:
                predicted_category = "Excellent"
            elif score >= 70:
                predicted_category = "Good"
            elif score >= 54:
                predicted_category = "Average"
            else:
                predicted_category = "Needs Improvement"
            confidence = 0.86

        # Score index (0-100)
        score_index = int(np.clip((data.cgpa / 10) * 35 + (data.attendance / 100) * 25 + (data.internalAvg / 100) * 25 + (data.assignmentScore / 100) * 15 - (data.arrears * 8), 20, 100))

        risk_level = "Low"
        if predicted_category == "Needs Improvement":
            risk_level = "High" if data.attendance >= 65 else "Critical"
        elif predicted_category == "Average":
            risk_level = "Moderate"

        return {
            "predictedCategory": predicted_category,
            "confidenceScore": round(float(confidence), 2),
            "score": score_index,
            "riskLevel": risk_level,
            "disclaimer": "AI-generated estimate based on academic history, not a guaranteed outcome."
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Performance prediction error: {str(e)}")

@app.post("/predict/placement")
def predict_placement(data: PlacementInput):
    try:
        input_data = pd.DataFrame([{
            'cgpa': data.cgpa,
            'attendance': data.attendance,
            'skillsCount': data.skillsCount,
            'certifications': data.certifications,
            'projects': data.projects,
            'aptitudeScore': data.aptitudeScore,
            'commScore': data.commScore,
            'internships': data.internships,
            'arrears': data.arrears
        }])

        if placement_model:
            predicted_category = placement_model.predict(input_data)[0]
            probabilities = placement_model.predict_proba(input_data)[0]
            class_idx = list(placement_model.classes_).index(predicted_category)
            confidence = float(probabilities[class_idx])
        else:
            calc_score = (data.cgpa / 10) * 25 + (data.aptitudeScore / 100) * 20 + (data.commScore / 100) * 15 + min(15, data.skillsCount * 3) + min(10, data.certifications * 5) + min(15, data.projects * 5) - (data.arrears * 10)
            if calc_score >= 78 and data.arrears == 0 and data.cgpa >= 7.5:
                predicted_category = "High readiness"
            elif calc_score >= 58:
                predicted_category = "Moderate readiness"
            else:
                predicted_category = "Needs preparation"
            confidence = 0.89

        readiness_score = int(np.clip((data.cgpa / 10) * 25 + (data.aptitudeScore / 100) * 20 + (data.commScore / 100) * 15 + min(15, data.skillsCount * 3) + min(10, data.certifications * 5) + min(15, data.projects * 5) - (data.arrears * 10), 25, 100))

        return {
            "predictedCategory": predicted_category,
            "confidenceScore": round(float(confidence), 2),
            "score": readiness_score,
            "disclaimer": "AI-generated estimate of placement readiness, not a guarantee of employment."
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Placement prediction error: {str(e)}")

if __name__ == '__main__':
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
