# 🎓 Smart ERP System for Colleges (AI-Powered)

A modern, full-stack, responsive **College Enterprise Resource Planning (ERP)** platform with integrated Artificial Intelligence for automated performance prediction, intelligent attendance analytics, placement employability scoring, and authenticated student assistant chatbot.

---

## 🌟 Key Features

### 👑 1. Role-Based Access Control (4 Specialized Portals)
- **Admin**: Student & Faculty management, Department catalog, Attendance auditor, Fee collections, Weekly timetable matrices, Campus announcements, and Institutional AI Analytics.
- **Faculty**: Assigned subjects, 1-click attendance entry, Continuous internal assessments/marks entry, Faculty schedule, and Broadcasts.
- **Student**: Academic 360 overview, Real-time attendance meter with statutory <75% condonation alerts, Weekly timetable grid, Fee payment simulator with instant official receipts, Report cards, On-campus placement hub with 1-click apply, and 24/7 AI Chatbot Assistant.
- **Placement Officer**: Corporate recruiter directory, Placement drive creation with cutoffs (CGPA/Arrears), Applicant round progression pipeline, and Institutional placement analytics.

---

### 🧠 2. Integrated Artificial Intelligence & Machine Learning
1. **AI Student Academic Performance Predictor**:
   - Random Forest & Gradient Boosting models trained on attendance percentage, continuous assessments, assignment scores, and prior CGPA.
   - Categorizes expected outcome into **Excellent**, **Good**, **Average**, and **Needs Improvement**.
   - Pinpoints strong subjects vs. areas requiring attention with actionable study roadmaps.
   - Distinctly labeled as an *AI-generated statistical estimate, not a guaranteed outcome*.

2. **AI Attendance Analytics & Anomaly Detection**:
   - Evaluates campus-wide presence trajectories and identifies drops compared with prior periods.
   - Highlights at-risk scholars below the statutory 75% examination eligibility threshold for proactive counseling.

3. **AI Placement Employability & Readiness Scoring**:
   - Multi-factor evaluation across CGPA, Technical Skills stack, Certifications, Project portfolio, and Aptitude metrics.
   - Generates readiness categories: **High readiness**, **Moderate readiness**, and **Needs preparation**.

4. **Authenticated Student AI Assistant / Chatbot**:
   - Answers live student queries with authenticated context:
     - *"What is my attendance?"*
     - *"What is my timetable today?"*
     - *"What fees are pending?"*
     - *"What are my upcoming exams?"*
     - *"How can I improve my performance?"*
     - *"What placement drives are available?"*
   - Strictly isolates student private records ensuring zero data exposure across accounts.

---

## 🔑 Demo Login Accounts

| Role | Email | Password | Access Highlights |
| :--- | :--- | :--- | :--- |
| **👑 Admin** | `admin@college.edu` | `Admin@123` | Full Institutional Management & AI Analytics |
| **👨‍🏫 Faculty** | `faculty@college.edu` | `Faculty@123` | Mark Attendance, Grade Exams, Class Schedules |
| **🎓 Student** | `student@college.edu` | `Student@123` | Personal Attendance, Timetable, Fees, AI Chatbot |
| **💼 Placement Officer** | `placement@college.edu` | `Placement@123` | Company Drives, Candidate Pipeline & CTC Stats |

> **Note:** The login screen also contains **1-Click Quick Demo Login** buttons to immediately test any role!

---

## 🏗️ Architecture & Technology Stack

- **Frontend**: React 18 (Vite), Tailwind CSS, Chart.js, React-ChartJS-2, Lucide Icons, Axios, React Router 6.
- **Backend API**: Node.js, Express.js REST API, Mongoose ODM, JWT Authentication, Bcrypt.js, MongoDB Memory Server fallback.
- **Database**: MongoDB (Local daemon or automatic zero-setup embedded memory database).
- **AI/ML Microservice**: Python FastAPI, Scikit-learn (RandomForest & GradientBoosting), Pandas, NumPy, Joblib.

---

## 🚀 Quick Start & Installation

### 1. Install Dependencies
```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install

# (Optional) Install Python AI microservice dependencies
cd ../ai-service
pip install -r requirements.txt
```

### 2. Database Seeding
The backend automatically checks and seeds **55+ realistic students**, faculty members, 5 departments, 30-day attendance history, fees, timetables, and placement drives on initial startup. To manually re-seed:
```bash
cd backend
npm run seed
```

### 3. Running the Application
Open 2 (or 3) terminal windows:

**Terminal 1 (Backend API - Port 5000):**
```bash
cd backend
npm start
```

**Terminal 2 (Frontend React App - Port 5173):**
```bash
cd frontend
npm run dev
```

**Terminal 3 (Python AI Service - Port 8000 - Optional):**
```bash
cd ai-service
python main.py
```
*(Note: The Node.js backend also includes an embedded ML inference algorithm so all AI features work seamlessly even without running the Python service!)*

Open `http://localhost:5173` in your browser.

---

## 📱 Mobile-First Responsive Design
Tested and optimized for:
- Desktop & Windows Laptops (1920x1080, 1366x768)
- Tablets & iPads (768px - 1024px)
- Mobile Browsers & Touch Screens (Android / iPhone 360px - 480px) with responsive sidebar drawer, touch cards, and scrollable matrices.
