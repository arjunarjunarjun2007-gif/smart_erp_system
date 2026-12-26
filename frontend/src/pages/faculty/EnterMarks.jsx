import React, { useState, useEffect } from 'react';
import { BookMarked, Save, CheckCircle2, Search, Filter } from 'lucide-react';
import { studentAPI, markAPI, dashboardAPI } from '../../services/api';

const EnterMarks = () => {
  const [facultyStats, setFacultyStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [examType, setExamType] = useState('Internal Assessment 1');
  const [maxMarks, setMaxMarks] = useState(50);
  const [markEntries, setMarkEntries] = useState({});
  const [remarks, setRemarks] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const initData = async () => {
    setLoading(true);
    try {
      const fRes = await dashboardAPI.getFacultyStats();
      if (fRes.data.success) {
        setFacultyStats(fRes.data);
        const subList = fRes.data.faculty?.assignedSubjects || [];
        if (subList.length > 0) {
          setSelectedSubject(subList[0]._id);
        }

        const deptId = fRes.data.faculty?.department?._id;
        const sRes = await studentAPI.getAll({ department: deptId, semester: 5, limit: 30 });
        if (sRes.data.success) {
          setStudents(sRes.data.data);
          const initialMarks = {};
          const initialRemarks = {};
          sRes.data.data.forEach((s) => {
            initialMarks[s._id] = Math.round(35 + Math.random() * 12);
            initialRemarks[s._id] = 'Good performance';
          });
          setMarkEntries(initialMarks);
          setRemarks(initialRemarks);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    initData();
  }, []);

  const handleMarkChange = (id, val) => {
    const num = Math.min(maxMarks, Math.max(0, Number(val)));
    setMarkEntries(prev => ({ ...prev, [id]: num }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccessMsg('');
    try {
      const entries = students.map((s) => ({
        student: s._id,
        marksObtained: Number(markEntries[s._id] || 0),
        remarks: remarks[s._id] || ''
      }));

      await markAPI.bulkSave({
        subject: selectedSubject,
        semester: 5,
        examType,
        maxMarks: Number(maxMarks),
        entries
      });

      setSuccessMsg(`Marks for ${students.length} students recorded successfully!`);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit marks');
    } finally {
      setSubmitting(false);
    }
  };

  const getGrade = (score, max) => {
    const pct = (score / max) * 100;
    if (pct >= 90) return { grade: 'O', color: 'bg-purple-100 text-purple-700' };
    if (pct >= 80) return { grade: 'A+', color: 'bg-emerald-100 text-emerald-700' };
    if (pct >= 70) return { grade: 'A', color: 'bg-blue-100 text-blue-700' };
    if (pct >= 60) return { grade: 'B+', color: 'bg-cyan-100 text-cyan-700' };
    if (pct >= 50) return { grade: 'B', color: 'bg-amber-100 text-amber-700' };
    return { grade: 'F', color: 'bg-rose-100 text-rose-700' };
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Academic Mark Evaluation</h1>
        <p className="text-xs text-slate-500 mt-0.5">Enter scores for continuous assessments, assignments, and practicals</p>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Exam Setup Card */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
          <h3 className="font-extrabold text-slate-800 text-sm">Assessment Config</h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Subject</label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
              >
                {facultyStats?.faculty?.assignedSubjects?.map((s) => (
                  <option key={s._id} value={s._id}>{s.name} ({s.code})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Assessment Type</label>
              <select
                value={examType}
                onChange={(e) => {
                  setExamType(e.target.value);
                  setMaxMarks(e.target.value.includes('Assignment') ? 25 : 50);
                }}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
              >
                <option value="Internal Assessment 1">Internal Assessment 1</option>
                <option value="Internal Assessment 2">Internal Assessment 2</option>
                <option value="Assignment">Assignment Submission</option>
                <option value="Model Exam">Model Examination</option>
                <option value="Semester End Exam">Semester End Exam</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Maximum Marks</label>
              <input
                type="number"
                value={maxMarks}
                onChange={(e) => setMaxMarks(Number(e.target.value))}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              />
            </div>
          </div>
        </div>

        {/* Student Marks Entry Table */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between text-xs font-bold text-slate-700">
            <span>Student Candidate ({students.length} scholars)</span>
            <span>Marks (Max: {maxMarks})</span>
          </div>

          <div className="divide-y divide-slate-100">
            {students.map((stud) => {
              const score = markEntries[stud._id] ?? 35;
              const gInfo = getGrade(score, maxMarks);

              return (
                <div key={stud._id} className="p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-brand-600 text-white flex items-center justify-center font-bold text-xs">
                      {stud.name?.[0]}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">{stud.name}</h4>
                      <p className="text-xs text-slate-400 font-mono">{stud.studentId}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        max={maxMarks}
                        value={score}
                        onChange={(e) => handleMarkChange(stud._id, e.target.value)}
                        className="w-20 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-extrabold text-right focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                      />
                      <span className="text-xs text-slate-400">/ {maxMarks}</span>
                    </div>

                    <span className={`px-2.5 py-1 rounded-md text-xs font-black min-w-[42px] text-center ${gInfo.color}`}>
                      {gInfo.grade}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-8 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-2xl text-xs font-extrabold shadow-lg shadow-brand-600/30 flex items-center gap-2 transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{submitting ? 'Saving Marks...' : 'Publish Assessment Marks'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default EnterMarks;
