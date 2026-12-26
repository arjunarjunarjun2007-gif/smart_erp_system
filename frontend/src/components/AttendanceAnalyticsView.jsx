import React, { useState, useEffect, useMemo } from 'react';
import { CalendarCheck, Filter, RotateCcw } from 'lucide-react';
import { attendanceAPI, studentAPI, subjectAPI, departmentAPI } from '../services/api';
import { AttendanceTrendLine, AttendanceDoughnut, SubjectPerformanceBar } from './ChartWidgets';

const AttendanceAnalyticsView = ({
  departmentId = '',
  semester = '',
  section = '',
  showPeriodWise = false,
  showSubjectWise = true,
  showCharts = true,
  allowClassFilters = false,
  allowDepartmentFilter = false,
  title = 'Student Attendance Reports & Analytics',
}) => {
  const [records, setRecords] = useState([]);
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const [viewMode, setViewMode] = useState(showPeriodWise ? 'period' : 'daily');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedDept, setSelectedDept] = useState(departmentId || '');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedSemester, setSelectedSemester] = useState(semester || '');
  const [selectedSection, setSelectedSection] = useState(section || '');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedStudent, setSelectedStudent] = useState('');

  useEffect(() => { setSelectedDept(departmentId || ''); }, [departmentId]);
  useEffect(() => { setSelectedSemester(semester || ''); }, [semester]);
  useEffect(() => { setSelectedSection(section || ''); }, [section]);

  useEffect(() => {
    if (allowDepartmentFilter) {
      departmentAPI.getAll().then((res) => {
        if (res.data.success) setDepartments(res.data.data || []);
      }).catch(() => {});
    }
  }, [allowDepartmentFilter]);

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      const effDept = departmentId || selectedDept || undefined;
      const effSem = semester || selectedSemester || undefined;
      const effSec = section || selectedSection || undefined;

      try {
        const [aRes, sRes, subRes, anRes] = await Promise.all([
          attendanceAPI.getAttendance({
            department: effDept,
            semester: effSem,
            section: effSec,
            year: selectedYear || undefined,
            subject: selectedSubject || undefined,
            student: selectedStudent || undefined,
            date: selectedDate || undefined,
          }),
          studentAPI.getAll({
            department: effDept,
            semester: effSem,
            section: effSec,
            limit: 120,
          }),
          subjectAPI.getAll({
            department: effDept,
            semester: effSem,
          }),
          showCharts
            ? attendanceAPI.getAnalytics({
                department: effDept,
                semester: effSem,
                section: effSec,
                year: selectedYear || undefined,
                subject: selectedSubject || undefined,
                student: selectedStudent || undefined,
                date: selectedDate || undefined,
              }).catch(() => ({ data: { success: false } }))
            : Promise.resolve({ data: { success: false } }),
        ]);

        if (aRes.data.success) setRecords(aRes.data.data || []);
        if (sRes.data.success) setStudents(sRes.data.data || []);
        if (subRes.data.success) setSubjects(subRes.data.data || []);
        if (anRes.data?.success) setAnalytics(anRes.data);
      } catch (err) {
        console.error('Failed to load attendance reports:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [
    departmentId, selectedDept, semester, selectedSemester, section, selectedSection,
    selectedYear, selectedSubject, selectedStudent, selectedDate, showCharts
  ]);

  const grouped = useMemo(() => {
    const map = {};
    records.forEach((r) => {
      const d = new Date(r.date);
      let key = '';
      if (viewMode === 'daily') {
        key = d.toISOString().split('T')[0];
      } else if (viewMode === 'weekly') {
        const weekStart = new Date(d);
        weekStart.setDate(d.getDate() - d.getDay());
        key = `Week of ${weekStart.toISOString().split('T')[0]}`;
      } else if (viewMode === 'monthly') {
        key = d.toLocaleString('default', { month: 'long', year: 'numeric' });
      } else if (viewMode === 'period') {
        key = `${r.timeSlot || 'Period 1'} • ${r.subject?.name || 'Subject'} (${d.toLocaleDateString()})`;
      } else if (viewMode === 'subject') {
        key = r.subject?.name ? `${r.subject.code ? `${r.subject.code} — ` : ''}${r.subject.name}` : 'General Session';
      }

      if (!map[key]) {
        map[key] = { label: key, sessions: 0, present: 0, total: 0 };
      }

      let presentForRow = r.presentCount || 0;
      let totalForRow = r.totalStudents || (r.records ? r.records.length : 0);

      if (selectedStudent) {
        const rec = (r.records || []).find((item) => {
          const id = typeof item.student === 'object' ? item.student?._id : item.student;
          return id === selectedStudent;
        });
        if (!rec) return;
        presentForRow = rec.status === 'Present' || rec.status === 'Late' ? 1 : 0;
        totalForRow = 1;
      }

      map[key].sessions += 1;
      map[key].present += presentForRow;
      map[key].total += totalForRow;
    });
    return Object.values(map);
  }, [records, viewMode, selectedStudent]);

  const tabs = [
    ...(showPeriodWise ? [{ id: 'period', label: 'Period-Wise' }] : []),
    { id: 'daily', label: 'Daily-Wise' },
    { id: 'weekly', label: 'Weekly-Wise' },
    { id: 'monthly', label: 'Monthly-Wise' },
    ...(showSubjectWise ? [{ id: 'subject', label: 'Subject-Wise' }] : []),
    { id: 'overall', label: 'Overall Student %' },
  ];

  const hasActiveFilters = selectedDate || selectedYear || selectedSubject || selectedStudent ||
    (!departmentId && selectedDept) || (!semester && selectedSemester) || (!section && selectedSection);

  const handleReset = () => {
    setSelectedDate('');
    setSelectedYear('');
    setSelectedSubject('');
    setSelectedStudent('');
    if (!departmentId) setSelectedDept('');
    if (!semester) setSelectedSemester('');
    if (!section) setSelectedSection('');
  };

  return (
    <div className="space-y-5">
      {/* Charts Overview Row */}
      {showCharts && analytics && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex flex-col items-center justify-center">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              {selectedStudent ? 'Filtered Student Rate' : 'Authorized Attendance Rate'}
            </h4>
            <AttendanceDoughnut percentage={analytics.summary?.overallRate || 0} />
            <div className="mt-3 text-center">
              <span className="text-xs text-slate-500 font-medium">
                {analytics.summary?.totalPresent || 0} Present / {analytics.summary?.totalEntries || 0} Marks across {analytics.summary?.totalSessions || 0} sessions
              </span>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Daily Attendance Trend</h4>
            <AttendanceTrendLine trends={analytics.dailyTrends || []} />
          </div>

          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Subject-Wise Attendance %</h4>
            {analytics.subjectBreakdown?.length > 0 ? (
              <SubjectPerformanceBar
                subjects={analytics.subjectBreakdown.map((s) => ({
                  code: s.code || s.name,
                  avgPercentage: s.percentage ?? s.rate ?? 0,
                }))}
                datasetLabel="Attendance %"
                color="#10b981"
              />
            ) : (
              <div className="h-60 flex items-center justify-center text-xs text-slate-400">
                No subject-wise attendance sessions in current filter.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Detailed Filterable Reports Card */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
              <CalendarCheck className="w-5 h-5 text-brand-600" />
              {title}
            </h3>
            <p className="text-xs text-slate-500">
              Track daily, weekly, monthly{showPeriodWise ? ', period-wise' : ''}{showSubjectWise ? ', subject-wise' : ''} attendance and overall student percentages
            </p>
          </div>

          <div className="flex flex-wrap bg-slate-100 p-1 rounded-xl text-xs font-bold">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setViewMode(t.id)}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  viewMode === t.id ? 'bg-white text-brand-700 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Multi-dimensional Filters Bar */}
        <div className="flex flex-wrap items-center gap-2.5 bg-slate-50 p-3 rounded-2xl border border-slate-100">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 mr-1">
            <Filter className="w-3.5 h-3.5" /> Filters:
          </div>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            aria-label="Filter by Date"
            className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
          />

          {allowDepartmentFilter && (
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>{d.name} ({d.code})</option>
              ))}
            </select>
          )}

          {allowClassFilters && !semester && (
            <>
              <select
                value={selectedYear}
                onChange={(e) => { setSelectedYear(e.target.value); setSelectedSemester(''); }}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
              >
                <option value="">All Years</option>
                <option value="1">1st Year</option>
                <option value="2">2nd Year</option>
                <option value="3">3rd Year</option>
                <option value="4">4th Year</option>
              </select>
              <select
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
              >
                <option value="">All Semesters</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>Semester {s}</option>
                ))}
              </select>
            </>
          )}

          {allowClassFilters && !section && (
            <select
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
            >
              <option value="">All Sections</option>
              {['A', 'B', 'C'].map((sec) => (
                <option key={sec} value={sec}>Section {sec}</option>
              ))}
            </select>
          )}

          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 max-w-[200px]"
          >
            <option value="">All Subjects</option>
            {subjects.map((sub) => (
              <option key={sub._id} value={sub._id}>{sub.code} - {sub.name}</option>
            ))}
          </select>

          <select
            value={selectedStudent}
            onChange={(e) => setSelectedStudent(e.target.value)}
            className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 max-w-[220px]"
          >
            <option value="">All Students</option>
            {students.map((st) => (
              <option key={st._id} value={st._id}>{st.name} ({st.registerNumber || st.studentId})</option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-100"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-7 h-7 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : viewMode === 'overall' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400">
                  <th className="py-2.5 px-3">Student</th>
                  <th className="py-2.5 px-3">Semester / Sec</th>
                  <th className="py-2.5 px-3">Overall Attendance %</th>
                  <th className="py-2.5 px-3">Standing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students
                  .filter((st) => !selectedStudent || st._id === selectedStudent)
                  .map((s) => {
                    const pct = Number(s.academicProfile?.overallAttendance ?? 0);
                    return (
                      <tr key={s._id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3">
                          <span className="font-bold text-slate-900">{s.name}</span>
                          <span className="block text-[10px] text-slate-400 font-mono">{s.registerNumber || s.studentId}</span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">Sem {s.semester} • Sec {s.section}</td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-slate-900">{pct}%</span>
                            <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${pct >= 75 ? 'bg-emerald-500' : 'bg-rose-500'}`}
                                style={{ width: `${Math.min(100, pct)}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${pct >= 75 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                            {pct >= 75 ? 'Eligible (≥75%)' : 'Low Attendance (<75%)'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                {students.length === 0 && (
                  <tr>
                    <td colSpan="4" className="py-8 text-center text-slate-400">No students found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400">
                  <th className="py-2.5 px-3">{viewMode === 'subject' ? 'Subject' : 'Period / Timeframe'}</th>
                  <th className="py-2.5 px-3">Sessions</th>
                  <th className="py-2.5 px-3">Present / Total</th>
                  <th className="py-2.5 px-3">Attendance %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {grouped.map((g) => {
                  const pct = g.total > 0 ? ((g.present / g.total) * 100).toFixed(1) : '0.0';
                  return (
                    <tr key={g.label} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-bold text-slate-900">{g.label}</td>
                      <td className="py-2.5 px-3 text-slate-600">{g.sessions} session(s)</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-800">{g.present} / {g.total}</td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${Number(pct) >= 75 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                          {pct}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {grouped.length === 0 && (
                  <tr>
                    <td colSpan="4" className="py-8 text-center text-slate-400">No attendance records found for this timeframe.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AttendanceAnalyticsView;
