import React, { useState, useEffect } from 'react';
import {
  CalendarCheck, Users, AlertTriangle, Clock, BookOpen, Filter,
  RotateCcw, FileSpreadsheet, Printer, GraduationCap, CheckCircle2
} from 'lucide-react';
import StatCard from '../../components/StatCard';
import {
  AttendanceDoughnut,
  AttendanceTrendLine,
  SubjectPerformanceBar,
  PlacementComparisonBar,
} from '../../components/ChartWidgets';
import { inchargeAPI } from '../../services/api';

const InchargeAttendance = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('period');
  const [timeframeMode, setTimeframeMode] = useState('daily');

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedFaculty, setSelectedFaculty] = useState('');
  const [selectedStudent, setSelectedStudent] = useState('');

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await inchargeAPI.getAttendanceAnalytics({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        subject: selectedSubject || undefined,
        faculty: selectedFaculty || undefined,
        student: selectedStudent || undefined,
      });
      if (res.data?.success) {
        setAnalytics(res.data);
      }
    } catch (err) {
      console.error('Failed to load incharge attendance analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [startDate, endDate, selectedSubject, selectedFaculty, selectedStudent]);

  const handleReset = () => {
    setStartDate('');
    setEndDate('');
    setSelectedSubject('');
    setSelectedFaculty('');
    setSelectedStudent('');
  };

  const handleExportReport = () => {
    const rows = (analytics?.studentSummary || []).map((st) => [
      st.studentId,
      st.name,
      st.present,
      st.late,
      st.absent,
      st.total,
      `${st.filteredPercentage}%`,
      `${st.overallAttendance}%`,
      st.overallAttendance >= 75 ? 'Eligible' : 'Low Attendance (<75%)',
    ]);
    const headers = ['Student ID', 'Student Name', 'Present', 'Late', 'Absent', 'Filtered Sessions', 'Filtered %', 'Overall %', 'Status'];
    const csv = [headers.join(','), ...rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `class_attendance_report_sem${analytics?.scope?.semester || ''}_${analytics?.scope?.section || ''}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const summary = analytics?.summary || {};
  const scope = analytics?.scope || {};
  const filters = analytics?.filters || { subjects: [], faculty: [], students: [] };
  const periodRecords = analytics?.periodWiseRecords || [];
  const dailyList = analytics?.dailyBreakdown || [];
  const weeklyList = analytics?.weeklyBreakdown || [];
  const monthlyList = analytics?.monthlyBreakdown || [];
  const subjectList = analytics?.subjectBreakdown || [];
  const facultyList = analytics?.facultyBreakdown || [];
  const missingEntries = analytics?.missingEntries || [];
  const studentList = analytics?.studentSummary || [];

  const activeTimeframeRows = timeframeMode === 'daily' ? dailyList : timeframeMode === 'weekly' ? weeklyList : monthlyList;

  return (
    <div className="space-y-6 animate-fade-in max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Class Attendance Analytics & Faculty Audit
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {scope.departmentCode || 'DEPT'} • Semester {scope.semester || 5} Section {scope.section || 'A'} — Period, Daily, Weekly, Monthly, Subject, Faculty & Missing Entry Detection
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={handleExportReport}
            className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Export Class Report CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Class Attendance Rate"
          value={`${summary.overallRate || 0}%`}
          subtitle={`${summary.totalPresent || 0} / ${summary.totalEntries || 0} period marks`}
          icon={CalendarCheck}
          color="emerald"
        />
        <StatCard
          title="Recorded Sessions"
          value={summary.totalSessions || 0}
          subtitle={`${facultyList.length} faculty logging`}
          icon={Clock}
          color="blue"
        />
        <StatCard
          title="Missing Attendance Entries"
          value={summary.missingEntriesCount || 0}
          subtitle="Scheduled slots unmarked"
          icon={AlertTriangle}
          color={summary.missingEntriesCount > 0 ? 'rose' : 'indigo'}
        />
        <StatCard
          title="Low Attendance Alerts"
          value={summary.lowAttendanceCount || 0}
          subtitle={`Out of ${summary.totalStudents || 0} students (<75%)`}
          icon={Users}
          color="amber"
        />
      </div>

      {/* Custom Date Range & Entity Filters */}
      <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-xs flex flex-wrap items-center gap-2.5 no-print">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 mr-1">
          <Filter className="w-4 h-4 text-slate-400" /> Custom Range & Filters:
        </div>

        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          aria-label="Start Date"
          className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
        />
        <span className="text-xs text-slate-400">to</span>
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          aria-label="End Date"
          className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
        />

        <select
          value={selectedSubject}
          onChange={(e) => setSelectedSubject(e.target.value)}
          className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold max-w-[190px]"
        >
          <option value="">All Subjects</option>
          {(filters.subjects || []).map((s) => (
            <option key={s._id} value={s._id}>{s.code} - {s.name}</option>
          ))}
        </select>

        <select
          value={selectedFaculty}
          onChange={(e) => setSelectedFaculty(e.target.value)}
          className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold max-w-[180px]"
        >
          <option value="">All Faculty</option>
          {(filters.faculty || []).map((f) => (
            <option key={f._id} value={f._id}>{f.name}</option>
          ))}
        </select>

        <select
          value={selectedStudent}
          onChange={(e) => setSelectedStudent(e.target.value)}
          className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold max-w-[190px]"
        >
          <option value="">All Students</option>
          {(filters.students || []).map((st) => (
            <option key={st._id} value={st._id}>{st.name} ({st.studentId})</option>
          ))}
        </select>

        {(startDate || endDate || selectedSubject || selectedFaculty || selectedStudent) && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-100"
          >
            <RotateCcw className="w-3 h-3" /> Reset
          </button>
        )}
      </div>

      {/* Charts Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex flex-col items-center justify-center">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Class Attendance Gauge</h4>
          <AttendanceDoughnut percentage={summary.overallRate || 0} />
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Daily Attendance Trend</h4>
          <AttendanceTrendLine
            trends={[...dailyList].reverse().slice(-14).map((d) => ({
              label: d.label,
              present: d.present,
              total: d.total,
            }))}
          />
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            {subjectList.length >= facultyList.length ? 'Subject-Wise Attendance %' : 'Faculty-Wise Session Attendance %'}
          </h4>
          {subjectList.length > 0 ? (
            <SubjectPerformanceBar
              subjects={subjectList.map((s) => ({ code: s.code || s.name, avgPercentage: s.rate }))}
              datasetLabel="Attendance %"
              color="#0c8fe9"
            />
          ) : (
            <PlacementComparisonBar items={facultyList} labelKey="name" valueKey="rate" datasetLabel="Rate %" color="#10b981" />
          )}
        </div>
      </div>

      {/* Interactive Analytics Tabs */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-5">
        <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1.5 rounded-2xl text-xs font-bold no-print">
          {[
            { id: 'period', label: `Period & Faculty Records (${periodRecords.length})` },
            { id: 'timeframes', label: 'Daily / Weekly / Monthly' },
            { id: 'subject', label: `Subject-Wise (${subjectList.length})` },
            { id: 'faculty', label: `Faculty-Wise (${facultyList.length})` },
            { id: 'missing', label: `Missing Entries (${missingEntries.length})`, alert: missingEntries.length > 0 },
            { id: 'students', label: `Class Report (${studentList.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl transition-all ${
                activeTab === tab.id
                  ? 'bg-white text-brand-700 shadow-2xs'
                  : tab.alert
                    ? 'text-rose-600 hover:bg-rose-50'
                    : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : activeTab === 'period' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400">
                  <th className="py-2.5 px-3">Date & Day</th>
                  <th className="py-2.5 px-3">Period & Slot</th>
                  <th className="py-2.5 px-3">Subject</th>
                  <th className="py-2.5 px-3">Faculty Member</th>
                  <th className="py-2.5 px-3">Present / Total</th>
                  <th className="py-2.5 px-3 text-right">Attendance %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {periodRecords.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3">
                      <span className="font-bold text-slate-900">{p.date}</span>
                      <span className="block text-[10px] text-slate-400">{p.day}</span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded bg-brand-50 text-brand-700 font-bold text-[10px]">Period {p.periodNumber}</span>
                      <span className="block text-[10px] font-mono text-slate-500 mt-0.5">{p.timeSlot}</span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="font-bold text-slate-800">{p.subject?.name || 'Subject'}</span>
                      <span className="block text-[10px] font-mono text-slate-400">{p.subject?.code}</span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="font-semibold text-slate-800">{p.faculty?.name || 'Assigned Faculty'}</span>
                      <span className="block text-[10px] text-slate-400">{p.faculty?.designation || ''}</span>
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-700">
                      {p.presentCount} / {p.totalStudents}
                      <span className="block text-[10px] text-rose-500">{p.absentCount} absent</span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${p.rate >= 75 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                        {p.rate}%
                      </span>
                    </td>
                  </tr>
                ))}
                {periodRecords.length === 0 && (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-slate-400">No period-wise records match your selected filters.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : activeTab === 'timeframes' ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              {['daily', 'weekly', 'monthly'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setTimeframeMode(m)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize ${
                    timeframeMode === m ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {m} Breakdown
                </button>
              ))}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400">
                    <th className="py-2.5 px-3">Timeframe</th>
                    <th className="py-2.5 px-3">Sessions Marked</th>
                    <th className="py-2.5 px-3">Present / Total Marks</th>
                    <th className="py-2.5 px-3 text-right">Rate %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeTimeframeRows.map((row) => (
                    <tr key={row.label} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-bold text-slate-900">
                        {row.label} {row.day ? `(${row.day})` : ''}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{row.sessions}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-800">{row.present} / {row.total}</td>
                      <td className="py-2.5 px-3 text-right">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${row.rate >= 75 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                          {row.rate}%
                        </span>
                      </td>
                    </tr>
                  ))}
                  {activeTimeframeRows.length === 0 && (
                    <tr>
                      <td colSpan="4" className="py-8 text-center text-slate-400">No attendance logs in this timeframe.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : activeTab === 'subject' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400">
                  <th className="py-2.5 px-3">Subject</th>
                  <th className="py-2.5 px-3">Code</th>
                  <th className="py-2.5 px-3">Sessions</th>
                  <th className="py-2.5 px-3">Present / Total</th>
                  <th className="py-2.5 px-3 text-right">Attendance %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subjectList.map((s) => (
                  <tr key={s._id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-bold text-slate-900 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-brand-600" /> {s.name}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-brand-700 font-bold">{s.code}</td>
                    <td className="py-2.5 px-3 text-slate-600">{s.sessions}</td>
                    <td className="py-2.5 px-3 text-slate-700 font-semibold">{s.present} / {s.total}</td>
                    <td className="py-2.5 px-3 text-right">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${s.rate >= 75 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                        {s.rate}%
                      </span>
                    </td>
                  </tr>
                ))}
                {subjectList.length === 0 && (
                  <tr><td colSpan="5" className="py-8 text-center text-slate-400">No subject records found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        ) : activeTab === 'faculty' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400">
                  <th className="py-2.5 px-3">Faculty Member</th>
                  <th className="py-2.5 px-3">Subjects Handled</th>
                  <th className="py-2.5 px-3">Periods Logged</th>
                  <th className="py-2.5 px-3">Present / Total</th>
                  <th className="py-2.5 px-3 text-right">Class Turnout %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {facultyList.map((f) => (
                  <tr key={f._id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <GraduationCap className="w-4 h-4 text-indigo-600" />
                        <div>
                          <span className="font-bold text-slate-900">{f.name}</span>
                          <span className="block text-[10px] text-slate-400">{f.designation}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex flex-wrap gap-1">
                        {(f.subjects || []).map((sc, i) => (
                          <span key={i} className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono text-[10px] font-bold">{sc}</span>
                        ))}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-700">{f.sessions} session(s)</td>
                    <td className="py-2.5 px-3 text-slate-600">{f.present} / {f.total}</td>
                    <td className="py-2.5 px-3 text-right">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${f.rate >= 75 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                        {f.rate}%
                      </span>
                    </td>
                  </tr>
                ))}
                {facultyList.length === 0 && (
                  <tr><td colSpan="5" className="py-8 text-center text-slate-400">No faculty attendance records found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        ) : activeTab === 'missing' ? (
          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Detected by comparing your class weekly Timetable periods against submitted Attendance entries for the selected date range (default: last 7 days).
              </span>
            </div>
            {missingEntries.length === 0 ? (
              <div className="p-10 text-center bg-emerald-50/50 rounded-2xl border border-emerald-100 text-emerald-800 text-xs font-bold flex flex-col items-center gap-2">
                <CheckCircle2 className="w-7 h-7 text-emerald-600" />
                Zero missing attendance entries detected for scheduled periods in this date range!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400">
                      <th className="py-2.5 px-3">Date & Day</th>
                      <th className="py-2.5 px-3">Period & Slot</th>
                      <th className="py-2.5 px-3">Scheduled Subject</th>
                      <th className="py-2.5 px-3">Scheduled Faculty</th>
                      <th className="py-2.5 px-3">Venue</th>
                      <th className="py-2.5 px-3 text-right">Audit Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {missingEntries.map((m, i) => (
                      <tr key={i} className="hover:bg-rose-50/30">
                        <td className="py-2.5 px-3">
                          <span className="font-bold text-slate-900">{m.date}</span>
                          <span className="block text-[10px] text-slate-400">{m.day}</span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-bold text-[10px]">Period {m.periodNumber}</span>
                          <span className="block text-[10px] font-mono text-slate-500 mt-0.5">{m.timeSlot}</span>
                        </td>
                        <td className="py-2.5 px-3 font-bold text-slate-800">
                          {m.subject?.name || 'Subject'} ({m.subject?.code || ''})
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 font-semibold">{m.faculty?.name || 'Assigned Faculty'}</td>
                        <td className="py-2.5 px-3 text-slate-500">{m.classroom}</td>
                        <td className="py-2.5 px-3 text-right">
                          <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 font-extrabold text-[10px]">
                            Missing Entry
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400">
                  <th className="py-2.5 px-3">Student</th>
                  <th className="py-2.5 px-3">Present</th>
                  <th className="py-2.5 px-3">Late</th>
                  <th className="py-2.5 px-3">Absent</th>
                  <th className="py-2.5 px-3">Filtered %</th>
                  <th className="py-2.5 px-3">Overall Attendance %</th>
                  <th className="py-2.5 px-3 text-right">Eligibility</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {studentList.map((st) => (
                  <tr key={st._id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3">
                      <span className="font-bold text-slate-900">{st.name}</span>
                      <span className="block text-[10px] font-mono text-slate-400">{st.studentId}</span>
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-emerald-700">{st.present}</td>
                    <td className="py-2.5 px-3 text-amber-700">{st.late}</td>
                    <td className="py-2.5 px-3 text-rose-600">{st.absent}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-800">{st.filteredPercentage}%</td>
                    <td className="py-2.5 px-3 font-extrabold text-brand-700">{st.overallAttendance}%</td>
                    <td className="py-2.5 px-3 text-right">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${st.overallAttendance >= 75 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                        {st.overallAttendance >= 75 ? 'Eligible (≥75%)' : 'Low Att (<75%)'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default InchargeAttendance;
