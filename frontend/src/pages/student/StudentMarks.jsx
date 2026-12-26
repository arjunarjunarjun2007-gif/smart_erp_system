import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { BookMarked, Award, BookOpen, Printer, Filter, Bot, Sparkles } from 'lucide-react';
import StatCard from '../../components/StatCard';
import { SubjectPerformanceBar } from '../../components/ChartWidgets';
import { markAPI } from '../../services/api';

const StudentMarks = () => {
  const { user } = useAuth();
  const student = user?.studentProfile || {};
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedSem, setSelectedSem] = useState('');

  useEffect(() => {
    const fetchMarks = async () => {
      try {
        const targetId = student._id || user?._id;
        if (!targetId) return;
        const res = await markAPI.getStudentReport(targetId);
        if (res.data.success) {
          setData(res.data);
        }
      } catch (err) {
        console.error('Failed to load marks report:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchMarks();
  }, [student._id, user?._id]);

  const marks = data?.marks || [];
  const rawSemGroups = data?.semesterGroups;
  const semesterGroups = Array.isArray(rawSemGroups)
    ? rawSemGroups
    : Object.values(rawSemGroups || {});
  const cgpa = data?.cgpa ?? student.academicProfile?.cgpa ?? 8.0;

  const filteredMarks = useMemo(() => {
    if (!selectedSem) return marks;
    return marks.filter((m) => String(m.semester) === String(selectedSem));
  }, [marks, selectedSem]);

  const subjectChartData = useMemo(() => {
    const map = new Map();
    filteredMarks.forEach((m) => {
      const code = m.subject?.code || m.subject?.name || 'Subj';
      if (!map.has(code)) map.set(code, { code, sum: 0, count: 0 });
      const entry = map.get(code);
      entry.sum += Number(m.percentage ?? (m.maxMarks ? (m.marksObtained / m.maxMarks) * 100 : 0));
      entry.count += 1;
    });
    return Array.from(map.values()).map((v) => ({
      code: v.code,
      avgPercentage: Number((v.sum / v.count).toFixed(1)),
    }));
  }, [filteredMarks]);

  const avgScore = filteredMarks.length > 0
    ? (filteredMarks.reduce((s, m) => s + Number(m.percentage ?? (m.maxMarks ? (m.marksObtained / m.maxMarks) * 100 : 0)), 0) / filteredMarks.length).toFixed(1)
    : '0.0';

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Academic Marks, CGPA & Semester Results</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Personal internal assessments, subject marks, semester results & academic performance analytics
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <Link
            to="/student/chatbot"
            className="px-3.5 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-xl text-xs font-bold flex items-center gap-1.5"
          >
            <Bot className="w-4 h-4" />
            <span>Ask AI to Explain Performance</span>
          </Link>
          <button
            onClick={() => window.print()}
            className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>Print Transcript</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Cumulative CGPA"
          value={`${Number(cgpa).toFixed(2)} / 10.0`}
          subtitle="All semesters combined"
          icon={Award}
          color="indigo"
        />
        <StatCard
          title="Subject Average"
          value={`${avgScore}%`}
          subtitle={`${filteredMarks.length} evaluated result(s)`}
          icon={BookOpen}
          color="blue"
        />
        <StatCard
          title="Semesters Recorded"
          value={semesterGroups.length || 1}
          subtitle="Verified term reports"
          icon={Sparkles}
          color="brand"
        />
        <StatCard
          title="Standing Arrears"
          value={student.academicProfile?.arrears || 0}
          subtitle={student.academicProfile?.arrears === 0 ? 'Clear record (0 Backlogs)' : 'Pending clearance'}
          icon={BookMarked}
          color={student.academicProfile?.arrears > 0 ? 'rose' : 'emerald'}
        />
      </div>

      {/* Semester Results Summary Cards */}
      {semesterGroups.length > 0 && (
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
          <h3 className="font-extrabold text-slate-900 text-base">Semester Results Overview</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {semesterGroups.map((grp) => (
              <button
                key={grp.semester}
                type="button"
                onClick={() => setSelectedSem(selectedSem === String(grp.semester) ? '' : String(grp.semester))}
                className={`p-4 rounded-2xl border text-left transition-all ${
                  String(selectedSem) === String(grp.semester)
                    ? 'bg-brand-50 border-brand-400 shadow-xs'
                    : 'bg-slate-50 border-slate-100 hover:border-brand-200'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-extrabold text-brand-700">Semester {grp.semester}</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                    {grp.avgPercentage ?? '—'}%
                  </span>
                </div>
                <p className="text-xs text-slate-600">{(grp.marks || grp.records || []).length} subject mark(s)</p>
                {(grp.estimatedGpa || grp.sgpa) && (
                  <p className="text-[11px] font-bold text-indigo-700 mt-1">Est. GPA: {grp.estimatedGpa || grp.sgpa}</p>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Academic Performance Chart */}
      {subjectChartData.length > 0 && (
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <h3 className="font-extrabold text-slate-900 text-base mb-1">Subject-Wise Academic Performance</h3>
          <p className="text-xs text-slate-400 mb-4">Percentage scored across evaluated courses</p>
          <SubjectPerformanceBar subjects={subjectChartData} datasetLabel="Score %" color="#4f46e5" />
        </div>
      )}

      {/* Evaluated Marks Report Table */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/60 flex flex-wrap items-center justify-between gap-3">
          <span className="font-bold text-xs text-slate-700">
            All Subject Marks & Semester Examination Results ({filteredMarks.length})
          </span>
          <div className="flex items-center gap-2 no-print">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedSem}
              onChange={(e) => setSelectedSem(e.target.value)}
              className="px-3 py-1 bg-white border border-slate-200 rounded-xl text-xs font-semibold"
            >
              <option value="">All Semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={s}>Semester {s}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="divide-y divide-slate-100 text-xs">
          {filteredMarks.map((m) => (
            <div key={m._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="font-bold text-sm text-slate-900">{m.subject?.name}</h4>
                <p className="text-slate-400 font-mono mt-0.5">
                  {m.subject?.code} • Sem {m.semester} • {m.examType} • {m.subject?.credits || 3} Credits
                </p>
                {m.remarks && <p className="text-slate-500 text-[11px] mt-1 italic">"{m.remarks}"</p>}
              </div>

              <div className="flex items-center gap-4 self-end sm:self-auto">
                <div className="text-right">
                  <span className="font-extrabold text-sm text-slate-900">{m.marksObtained} / {m.maxMarks}</span>
                  <span className="block text-[11px] text-slate-400">{m.percentage}%</span>
                </div>
                <span className="px-3 py-1 bg-brand-50 text-brand-700 border border-brand-200 font-black rounded-xl text-xs min-w-[45px] text-center">
                  {m.grade}
                </span>
              </div>
            </div>
          ))}
          {filteredMarks.length === 0 && (
            <p className="p-8 text-center text-slate-400">No subject marks recorded for selected semester.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentMarks;
