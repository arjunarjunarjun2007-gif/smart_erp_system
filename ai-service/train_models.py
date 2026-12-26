import os
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, accuracy_score
import joblib

# Ensure models directory exists
MODELS_DIR = os.path.join(os.path.dirname(__file__), 'models')
os.makedirs(MODELS_DIR, exist_ok=True)

def generate_and_train_performance_model():
    print("[AI Training] Training Student Performance Prediction Model...")
    np.random.seed(42)
    n_samples = 2500

    cgpa = np.random.uniform(5.0, 9.8, n_samples)
    attendance = np.random.uniform(50.0, 99.0, n_samples)
    internal_avg = np.clip(cgpa * 10 + np.random.normal(0, 7, n_samples), 35, 100)
    assignment_score = np.clip(internal_avg + np.random.normal(5, 5, n_samples), 40, 100)
    arrears = np.where(cgpa < 6.5, np.random.choice([1, 2, 3, 4], n_samples, p=[0.4, 0.3, 0.2, 0.1]), 0)

    # Compute composite target category
    composite_index = (
        (cgpa / 10.0) * 35 +
        (attendance / 100.0) * 25 +
        (internal_avg / 100.0) * 25 +
        (assignment_score / 100.0) * 15 -
        (arrears * 8)
    )

    categories = []
    for score, arr in zip(composite_index, arrears):
        if score >= 82 and arr == 0:
            categories.append('Excellent')
        elif score >= 70 and arr <= 1:
            categories.append('Good')
        elif score >= 54:
            categories.append('Average')
        else:
            categories.append('Needs Improvement')

    df = pd.DataFrame({
        'cgpa': cgpa,
        'attendance': attendance,
        'internalAvg': internal_avg,
        'assignmentScore': assignment_score,
        'arrears': arrears,
        'category': categories
    })

    X = df[['cgpa', 'attendance', 'internalAvg', 'assignmentScore', 'arrears']]
    y = df['category']

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    rf_model = RandomForestClassifier(n_estimators=120, max_depth=8, random_state=42)
    rf_model.fit(X_train, y_train)

    preds = rf_model.predict(X_test)
    acc = accuracy_score(y_test, preds)
    print(f"[OK] Performance Model Trained! Accuracy: {acc * 100:.2f}%")

    model_path = os.path.join(MODELS_DIR, 'performance_rf_model.joblib')
    joblib.dump(rf_model, model_path)
    print(f"[Saved] Model saved to: {model_path}")
    return rf_model

def generate_and_train_placement_model():
    print("\n[AI Training] Training Placement Employability & Readiness Model...")
    np.random.seed(101)
    n_samples = 2500

    cgpa = np.random.uniform(5.5, 9.9, n_samples)
    attendance = np.random.uniform(60.0, 99.0, n_samples)
    skills_count = np.random.randint(1, 8, n_samples)
    certifications = np.random.randint(0, 5, n_samples)
    projects = np.random.randint(0, 5, n_samples)
    aptitude_score = np.clip(cgpa * 8.5 + np.random.normal(5, 8, n_samples), 40, 100)
    comm_score = np.random.uniform(50, 98, n_samples)
    internships = np.where(cgpa >= 8.0, np.random.choice([0, 1, 2], n_samples, p=[0.4, 0.45, 0.15]), 0)
    arrears = np.where(cgpa < 6.8, np.random.choice([1, 2, 3], n_samples, p=[0.5, 0.3, 0.2]), 0)

    score_index = (
        (cgpa / 10.0) * 25 +
        (aptitude_score / 100.0) * 20 +
        (comm_score / 100.0) * 15 +
        np.minimum(15, skills_count * 3) +
        np.minimum(10, certifications * 5) +
        np.minimum(15, projects * 5) -
        (arrears * 10)
    )

    readiness = []
    for s, arr, c in zip(score_index, arrears, cgpa):
        if s >= 78 and arr == 0 and c >= 7.5:
            readiness.append('High readiness')
        elif s >= 58 and arr <= 1:
            readiness.append('Moderate readiness')
        else:
            readiness.append('Needs preparation')

    df = pd.DataFrame({
        'cgpa': cgpa,
        'attendance': attendance,
        'skillsCount': skills_count,
        'certifications': certifications,
        'projects': projects,
        'aptitudeScore': aptitude_score,
        'commScore': comm_score,
        'internships': internships,
        'arrears': arrears,
        'readiness': readiness
    })

    X = df[['cgpa', 'attendance', 'skillsCount', 'certifications', 'projects', 'aptitudeScore', 'commScore', 'internships', 'arrears']]
    y = df['readiness']

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=101)

    gb_model = GradientBoostingClassifier(n_estimators=100, max_depth=5, random_state=101)
    gb_model.fit(X_train, y_train)

    preds = gb_model.predict(X_test)
    acc = accuracy_score(y_test, preds)
    print(f"[OK] Placement Model Trained! Accuracy: {acc * 100:.2f}%")

    model_path = os.path.join(MODELS_DIR, 'placement_gb_model.joblib')
    joblib.dump(gb_model, model_path)
    print(f"[Saved] Model saved to: {model_path}")
    return gb_model

if __name__ == '__main__':
    generate_and_train_performance_model()
    generate_and_train_placement_model()
    print("\n[Complete] All AI/ML Models successfully generated and ready for inference!")
