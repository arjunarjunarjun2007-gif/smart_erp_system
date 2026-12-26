import React, { useState, useEffect, useMemo } from 'react';
import { Award, BookMarked, Users, Search, Filter, TrendingUp } from 'lucide-react';
import StatCard from '../../components/StatCard';
import {
  PerformanceDistributionChart,
  SubjectPerformanceBar,
} from '../../components/ChartWidgets';
import { inchargeAPI, markAPI } from '../../services/api';

const InchargeAcademics = () => {
  const [students, setStudents] = useState([]);
  const [marks, setMarks] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStudent, setSelectedStudent] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [selectedExamType, setSelectedExamType] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      try {
        const [sRes, mRes, aRes] = await Promise.all([
          inchargeAPI.getClassStudents({ limit: 120 }),
          markAPI.getMarks({
            semester: selectedSemester || undefined,
            subject: selectedSubject || undefined,
            student: selectedStudent || undefined,
          }),
          markAPI.getAnalytics({
            semester: selectedSemester || undefined,
          }).catch(() => ({ data: { success: false } })),
        ]);
        const classStudents = sRes.data?.data || [];
        setStudents(classStudents);
        setMarks(mRes.data?.data || []);
        if (aRes.data?.success) setAnalytics(aRes.data);
      } catch (err) {
        console.error('Failed to load class academics:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [selectedSemester, selectedSubject, selectedStudent]);

  const subjectOptions = useMemo(() => {
    const map = new Map();
    marks.forEach((m) => {
      if (m.subject?._id) {
        map.set(m.subject._id, `${m.subject.code ? `${m.subject.code} - ` : ''}${m.subject.name}`);
      }
    });
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [marks]);

  const examTypes = useMemo(
    () => Array.from(new Set(marks.map((m) => m.examType).filter(Boolean))),
    [marks]
  );

  const filteredStudents = students.filter((s) => {
    const q = searchTerm.toLowerCase();
    const matchQ = !q || s.name?.toLowerCase().includes(q) || s.studentId?.toLowerCase().includes(q);
    const matchSelected = !selectedStudent || s._id === selectedStudent;
    return matchQ && matchSelected;
  });

  const filteredMarks = marks.filter((m) => {
    const q = searchTerm.toLowerCase();
    const stuName = m.student?.name?.toLowerCase() || '';
    const stuId = m.student?.studentId?.toLowerCase() || '';
    const matchSearch = !q || stuName.includes(q) || stuId.includes(q);
    const matchExam = !selectedExamType || m.examType === selectedExamType;
    return matchSearch && matchExam;
  });

  const avgCgpa = students.length > 0
    ? (students.reduce((sum, s) => sum + Number(s.academicProfile?.cgpa || 0), 0) / students.length).toFixed(2)
    : '0.00';

  const avgClassPct = filteredMarks.length > 0
    ? (filteredMarks.reduce((sum, m) => sum + Number(m.percentage ?? (m.maxMarks ? (m.marksObtained / m.maxMarks) * 100 : 0)), 0) / filteredMarks.length).toFixed(1)
    : '0.0';

  return (
    <div className="space-y-6 animate-fade-in max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Class Marks, CGPA & Semester Results</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          View student marks, all subject marks, student CGPA, semester results & class academic performance analytics
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Class Students" value={students.length} subtitle="Assigned class roster" icon={Users} color="blue" />
        <StatCard title="Class Average CGPA" value={`${avgCgpa} / 10`} subtitle="Cumulative GPA" icon={Award} color="purple" />
        <StatCard title="Class Assessment Avg" value={`${avgClassPct}%`} subtitle="Filtered score average" icon={TrendingUp} color="indigo" />
        <StatCard title="Subject Mark Entries" value={filteredMarks.length} subtitle="Recorded evaluations" icon={BookMarked} color="emerald" />
      </div>

      {/* Filters */}
      <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search student by name or ID..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={selectedStudent}
            onChange={(e) => setSelectedStudent(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold max-w-[200px]"
          >
            <option value="">All Class Students</option>
            {students.map((st) => (
              <option key={st._id} value={st._id}>{st.name} ({st.studentId})</option>
            ))}
          </select>

          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold max-w-[200px]"
          >
            <option value="">All Subjects</option>
            {subjectOptions.map((sub) => (
              <option key={sub.id} value={sub.id}>{sub.label}</option>
            ))}
          </select>

          <select
            value={selectedSemester}
            onChange={(e) => setSelectedSemester(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
          >
            <option value="">All Semesters</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
              <option key={s} value={s}>Semester {s}</option>
            ))}
          </select>

          <select
            value={selectedExamType}
            onChange={(e) => setSelectedExamType(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
          >
            <option value="">All Exam Types</option>
            {examTypes.map((et) => (
              <option key={et} value={et}>{et}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Class Performance Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <h3 className="font-extrabold text-slate-900 text-sm mb-1">Class CGPA Distribution</h3>
          <p className="text-[11px] text-slate-400 mb-3">Scholars categorized across performance bands</p>
          <PerformanceDistributionChart ranges={analytics?.cgpaRanges || []} />
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <h3 className="font-extrabold text-slate-900 text-sm mb-1">Subject-Wise Class Average %</h3>
          <p className="text-[11px] text-slate-400 mb-3">Average marks per subject across your class</p>
          {analytics?.subjectAverages?.length ? (
            <SubjectPerformanceBar subjects={analytics.subjectAverages} />
          ) : (
            <div className="h-56 flex items-center justify-center text-xs text-slate-400">
              No subject average data recorded yet.
            </div>
          )}
        </div>
      </div>

      {/* Student CGPA & Summary */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm overflow-x-auto">
        <h3 className="font-extrabold text-slate-900 text-base mb-4">Student CGPA & Overall Standing</h3>
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-7 h-7 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400">
                <th className="py-2.5 px-3">Student</th>
                <th className="py-2.5 px-3">CGPA</th>
                <th className="py-2.5 px-3">Attendance %</th>
                <th className="py-2.5 px-3">Arrears</th>
                <th className="py-2.5 px-3">Evaluations Logged</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.map((s) => {
                const subCount = marks.filter((m) => (m.student?._id || m.student) === s._id).length;
                return (
                  <tr key={s._id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3">
                      <span className="font-bold text-slate-900">{s.name}</span>
                      <span className="block text-[10px] text-slate-400 font-mono">{s.studentId}</span>
                    </td>
                    <td className="py-2.5 px-3 font-extrabold text-brand-700">{Number(s.academicProfile?.cgpa ?? 0).toFixed(2)}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-700">{s.academicProfile?.overallAttendance ?? '—'}%</td>
                    <td className="py-2.5 px-3">{s.academicProfile?.arrears || 0}</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-600">{subCount} result(s)</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* All Subject Marks & Semester Results */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm overflow-x-auto">
        <h3 className="font-extrabold text-slate-900 text-base mb-4">
          All Subject Marks & Semester Results ({filteredMarks.length})
        </h3>
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400">
              <th className="py-2.5 px-3">Student</th>
              <th className="py-2.5 px-3">Subject</th>
              <th className="py-2.5 px-3">Semester / Year</th>
              <th className="py-2.5 px-3">Exam Type</th>
              <th className="py-2.5 px-3">Marks</th>
              <th className="py-2.5 px-3">Percentage</th>
              <th className="py-2.5 px-3">Grade</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredMarks.map((m) => {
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
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[10px]">{m.grade || 'A'}</span>
                  </td>
                </tr>
              );
            })}
            {filteredMarks.length === 0 && (
              <tr>
                <td colSpan="7" className="py-8 text-center text-slate-400">No subject marks recorded for selected filters.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default InchargeAcademics;
