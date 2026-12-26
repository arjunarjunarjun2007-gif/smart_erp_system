import React, { useState, useEffect } from 'react';
import { Award, TrendingUp, BookOpen, Users, Filter } from 'lucide-react';
import StatCard from '../../components/StatCard';
import {
  PerformanceDistributionChart,
  SemesterTrendLine,
  SubjectPerformanceBar,
} from '../../components/ChartWidgets';
import { studentAPI, markAPI } from '../../services/api';

const HODAcademics = () => {
  const [students, setStudents] = useState([]);
  const [marks, setMarks] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [selectedSem, setSelectedSem] = useState('');
  const [selectedStudent, setSelectedStudent] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [sRes, mRes, aRes] = await Promise.all([
          studentAPI.getAll({ limit: 200 }),
          markAPI.getMarks({
            semester: selectedSem || undefined,
            student: selectedStudent || undefined,
            academicYear: academicYear || undefined,
          }),
          markAPI.getAnalytics({
            semester: selectedSem || undefined,
            academicYear: academicYear || undefined,
          }).catch(() => ({ data: { success: false } })),
        ]);

        if (sRes.data.success) setStudents(sRes.data.data || []);
        if (mRes.data.success) setMarks(mRes.data.data || []);
        if (aRes.data?.success) setAnalytics(aRes.data);
      } catch (err) {
        console.error('Failed to load HOD academics:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [selectedSem, selectedStudent, academicYear]);

  const filteredStudents = students.filter((s) => (!selectedSem || String(s.semester) === String(selectedSem)));
  const avgCgpa = filteredStudents.length > 0
    ? (filteredStudents.reduce((sum, s) => sum + Number(s.academicProfile?.cgpa || 0), 0) / filteredStudents.length).toFixed(2)
    : '0.00';
  const distinctionCount = filteredStudents.filter((s) => Number(s.academicProfile?.cgpa || 0) >= 8.5).length;
  const passCount = marks.filter((m) => Number(m.percentage ?? (m.maxMarks ? (m.marksObtained / m.maxMarks) * 100 : 0)) >= 50).length;
  const passRate = marks.length > 0 ? ((passCount / marks.length) * 100).toFixed(1) : '100.0';

  return (
    <div className="space-y-6 animate-fade-in max-w-7xl mx-auto">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Department Academic Performance & Semester Results</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Department-wise CGPA analytics, semester academic trends, and filterable examination results
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={selectedStudent}
            onChange={(e) => setSelectedStudent(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold max-w-[200px]"
          >
            <option value="">All Dept Students</option>
            {students.map((st) => (
              <option key={st._id} value={st._id}>{st.name} ({st.registerNumber || st.studentId})</option>
            ))}
          </select>

          <select
            value={selectedSem}
            onChange={(e) => setSelectedSem(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold"
          >
            <option value="">All Semesters</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
              <option key={s} value={s}>Semester {s}</option>
            ))}
          </select>

          <select
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold"
          >
            <option value="">All Academic Years</option>
            <option value="2025-2026">2025-2026</option>
            <option value="2024-2025">2024-2025</option>
            <option value="2023-2024">2023-2024</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Department Avg CGPA" value={`${analytics?.summary?.avgCgpa ?? avgCgpa} / 10`} subtitle="Across enrolled scholars" icon={Award} color="purple" />
        <StatCard title="Distinction (≥8.5)" value={distinctionCount} subtitle="Top academic performers" icon={TrendingUp} color="emerald" />
        <StatCard title="Assessment Pass Rate" value={`${passRate}%`} subtitle={`${marks.length} graded entries`} icon={BookOpen} color="blue" />
        <StatCard title="Evaluated Scholars" value={filteredStudents.length} subtitle="Active department students" icon={Users} color="amber" />
      </div>

      {/* Department Academic Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <h3 className="font-extrabold text-slate-900 text-sm mb-1">CGPA Tier Distribution</h3>
          <p className="text-[11px] text-slate-400 mb-3">Scholars grouped by CGPA band</p>
          <PerformanceDistributionChart ranges={analytics?.cgpaRanges || []} />
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <h3 className="font-extrabold text-slate-900 text-sm mb-1">Semester-Wise Academic Trend</h3>
          <p className="text-[11px] text-slate-400 mb-3">Average mark percentage per semester</p>
          {analytics?.semesterTrends?.length ? (
            <SemesterTrendLine trends={analytics.semesterTrends} />
          ) : (
            <div className="h-60 flex items-center justify-center text-xs text-slate-400">No semester trend data available.</div>
          )}
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <h3 className="font-extrabold text-slate-900 text-sm mb-1">Subject Performance Averages</h3>
          <p className="text-[11px] text-slate-400 mb-3">Department course average percentages</p>
          {analytics?.subjectAverages?.length ? (
            <SubjectPerformanceBar subjects={analytics.subjectAverages} />
          ) : (
            <div className="h-60 flex items-center justify-center text-xs text-slate-400">No subject averages available.</div>
          )}
        </div>
      </div>

      {/* Department-Wise Student CGPA Ranking */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm overflow-x-auto">
        <h3 className="font-extrabold text-slate-900 text-base mb-4">Department Student CGPA & Academic Standing</h3>
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400">
                <th className="py-2.5 px-3">Student</th>
                <th className="py-2.5 px-3">Sem / Sec</th>
                <th className="py-2.5 px-3">CGPA</th>
                <th className="py-2.5 px-3">Attendance %</th>
                <th className="py-2.5 px-3">Arrears</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[...filteredStudents]
                .filter((s) => !selectedStudent || s._id === selectedStudent)
                .sort((a, b) => (b.academicProfile?.cgpa || 0) - (a.academicProfile?.cgpa || 0))
                .map((s) => (
                  <tr key={s._id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3">
                      <span className="font-bold text-slate-900">{s.name}</span>
                      <span className="block text-[10px] text-slate-400 font-mono">{s.registerNumber || s.studentId}</span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">Sem {s.semester} • Sec {s.section}</td>
                    <td className="py-2.5 px-3 font-extrabold text-brand-700">{Number(s.academicProfile?.cgpa ?? 0).toFixed(2)}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-700">{s.academicProfile?.overallAttendance ?? '—'}%</td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${(s.academicProfile?.arrears || 0) === 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                        {s.academicProfile?.arrears || 0} Arrears
                      </span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Semester Results Table */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm overflow-x-auto">
        <h3 className="font-extrabold text-slate-900 text-base mb-4">Semester Results & Subject Assessments ({marks.length})</h3>
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400">
              <th className="py-2.5 px-3">Student</th>
              <th className="py-2.5 px-3">Subject</th>
              <th className="py-2.5 px-3">Semester / Year</th>
              <th className="py-2.5 px-3">Exam Type</th>
              <th className="py-2.5 px-3">Score</th>
              <th className="py-2.5 px-3">Percentage</th>
              <th className="py-2.5 px-3">Grade</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {marks.map((m) => {
              const pct = Number(m.percentage ?? (m.maxMarks ? (m.marksObtained / m.maxMarks) * 100 : 0)).toFixed(1);
              return (
                <tr key={m._id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3">
                    <span className="font-bold text-slate-900">{m.student?.name || 'Student'}</span>
                    <span className="block text-[10px] text-slate-400 font-mono">{m.student?.studentId}</span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-700">{m.subject?.name || 'Subject'} ({m.subject?.code || ''})</td>
                  <td className="py-2.5 px-3 text-slate-600">Sem {m.semester} • {m.academicYear || '2025-2026'}</td>
                  <td className="py-2.5 px-3 text-slate-600">{m.examType || 'Assessment'}</td>
                  <td className="py-2.5 px-3 font-bold text-slate-900">{m.marksObtained ?? '—'} / {m.maxMarks || 100}</td>
                  <td className="py-2.5 px-3 font-extrabold text-brand-700">{pct}%</td>
                  <td className="py-2.5 px-3">
                    <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold text-[10px]">{m.grade || 'A'}</span>
                  </td>
                </tr>
              );
            })}
            {marks.length === 0 && (
              <tr>
                <td colSpan="7" className="py-8 text-center text-slate-400">No semester marks recorded for these filters.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default HODAcademics;
