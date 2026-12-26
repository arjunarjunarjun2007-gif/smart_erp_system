import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { CalendarCheck, AlertTriangle, CheckCircle2, BookOpen, Filter, RotateCcw, Clock } from 'lucide-react';
import { AttendanceDoughnut, AttendanceTrendLine } from '../../components/ChartWidgets';
import StatCard from '../../components/StatCard';
import { attendanceAPI, leaveAPI } from '../../services/api';

const StudentAttendance = () => {
  const { user } = useAuth();
  const student = user?.studentProfile || {};
  const [data, setData] = useState(null);
  const [leaves, setLeaves] = useState([]);
  const [leaveType, setLeaveType] = useState('Medical');
  const [leaveStart, setLeaveStart] = useState(new Date().toISOString().split('T')[0]);
  const [leaveEnd, setLeaveEnd] = useState(new Date().toISOString().split('T')[0]);
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveSaving, setLeaveSaving] = useState(false);
  const [leaveMsg, setLeaveMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [logView, setLogView] = useState('period');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    const fetchAttendance = async () => {
      try {
        const targetId = student._id || user?._id;
        if (!targetId) return;
        const [res, lRes] = await Promise.all([
          attendanceAPI.getStudentAttendance(targetId, {
            startDate: startDate || undefined,
            endDate: endDate || undefined,
          }),
          leaveAPI.getAll().catch(() => ({ data: { success: false } }))
        ]);
        if (res.data.success) {
          setData(res.data);
        }
        if (lRes.data?.success) {
          setLeaves(lRes.data.data || []);
        }
      } catch (err) {
        console.error('Failed to load student attendance:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAttendance();
  }, [student._id, user?._id, startDate, endDate]);

  const summary = data?.summary || {
    totalClasses: 0,
    presentCount: 0,
    absentCount: 0,
    lateCount: 0,
    overallPercentage: Number(student.academicProfile?.overallAttendance || 0),
    isAtRisk: false,
  };
  const subjectStats = data?.subjectStats || [];
  const monthlyTrends = data?.monthlyTrends || [];
  const history = data?.history || [];

  const filteredHistory = useMemo(() => {
    if (!selectedSubject) return history;
    return history.filter((h) => (h.subject?._id || h.subject) === selectedSubject || h.subject?.code === selectedSubject);
  }, [history, selectedSubject]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Personal Attendance Tracker</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Period-wise, subject-wise, and date-wise attendance history with present/absent status and summaries
        </p>
      </div>

      {summary.isAtRisk && (
        <div className="p-4 bg-rose-500/10 border border-rose-300/60 rounded-2xl flex items-center gap-3">
          <div className="p-2.5 bg-rose-500 text-white rounded-xl">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-rose-950">Statutory Condonation Alert ({summary.overallPercentage}%)</h4>
            <p className="text-xs text-rose-800">
              Your overall attendance is below the mandatory 75% threshold. Please attend upcoming lectures to maintain semester examination eligibility.
            </p>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Overall Attendance"
          value={`${summary.overallPercentage}%`}
          subtitle={summary.isAtRisk ? 'Below 75% threshold' : 'Good Standing'}
          icon={CalendarCheck}
          color={summary.isAtRisk ? 'rose' : 'emerald'}
        />
        <StatCard
          title="Total Classes Held"
          value={summary.totalClasses}
          subtitle="Recorded academic periods"
          icon={BookOpen}
          color="blue"
        />
        <StatCard
          title="Sessions Present"
          value={(summary.presentCount || 0) + (summary.lateCount || 0)}
          subtitle={`Present: ${summary.presentCount || 0} • Late: ${summary.lateCount || 0}`}
          icon={CheckCircle2}
          color="indigo"
        />
        <StatCard
          title="Sessions Absent"
          value={summary.absentCount}
          subtitle="Missed class hours"
          icon={AlertTriangle}
          color="amber"
        />
      </div>

      {/* Attendance Visualization Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col items-center justify-center">
          <h3 className="font-extrabold text-slate-900 text-sm mb-3">Overall Attendance Ratio</h3>
          <AttendanceDoughnut percentage={summary.overallPercentage} />
        </div>
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <h3 className="font-extrabold text-slate-900 text-sm mb-3">Monthly Attendance Momentum</h3>
          <AttendanceTrendLine
            trends={monthlyTrends.map((t) => ({
              label: t.month || t.label,
              present: t.attended ?? t.present ?? t.percentage,
              total: t.total || 100,
            }))}
          />
        </div>
      </div>

      {/* Subject-Wise Attendance Breakdown */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
        <h3 className="font-extrabold text-slate-900 text-base mb-4">Subject-Wise Attendance Summary</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjectStats.map((sub, idx) => {
            const isSubLow = sub.percentage < 75;
            return (
              <div
                key={idx}
                className="p-5 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-xs font-bold text-brand-600">{sub.code}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${isSubLow ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                      {sub.percentage}%
                    </span>
                  </div>
                  <h4 className="font-bold text-sm text-slate-900 mb-1">{sub.name}</h4>
                  <p className="text-xs text-slate-500">{sub.attended} / {sub.total} periods attended</p>
                </div>

                <div className="w-full bg-slate-200 h-2 rounded-full mt-4 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${isSubLow ? 'bg-rose-500' : 'bg-brand-500'}`}
                    style={{ width: `${Math.min(100, sub.percentage)}%` }}
                  ></div>
                </div>
              </div>
            );
          })}
          {subjectStats.length === 0 && (
            <p className="text-xs text-slate-400 col-span-full text-center py-6">No subject attendance sessions recorded yet.</p>
          )}
        </div>
      </div>

      {/* Period-Wise, Date-Wise (Daily), Weekly & Monthly Attendance History */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/60 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-brand-600" />
              Attendance History ({logView === 'period' ? 'Period-Wise' : logView === 'daily' ? 'Date-Wise' : logView === 'weekly' ? 'Weekly Summary' : 'Monthly Summary'})
            </span>

            <div className="flex flex-wrap bg-slate-200/70 p-1 rounded-xl text-xs font-bold">
              {[
                { id: 'period', label: 'Period-Wise' },
                { id: 'daily', label: 'Date-Wise' },
                { id: 'weekly', label: 'Weekly' },
                { id: 'monthly', label: 'Monthly' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLogView(t.id)}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    logView === t.id ? 'bg-white text-brand-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-label="Start Date"
              className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-label="End Date"
              className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold"
            />
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold"
            >
              <option value="">All Subjects</option>
              {subjectStats.map((s) => (
                <option key={s.code} value={s.code}>{s.code} - {s.name}</option>
              ))}
            </select>
            {(startDate || endDate || selectedSubject) && (
              <button
                type="button"
                onClick={() => { setStartDate(''); setEndDate(''); setSelectedSubject(''); }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-100"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            )}
          </div>
        </div>

        {logView === 'period' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400 bg-slate-50/40">
                  <th className="py-2.5 px-4">Date & Period</th>
                  <th className="py-2.5 px-4">Time Slot</th>
                  <th className="py-2.5 px-4">Subject</th>
                  <th className="py-2.5 px-4">Faculty</th>
                  <th className="py-2.5 px-4">Topic</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistory.map((h, idx) => (
                  <tr key={h._id || idx} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4">
                      <span className="font-bold text-slate-900">
                        {new Date(h.date).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
                      </span>
                      <span className="block text-[10px] font-bold text-brand-600">Period {h.periodNumber || 1}</span>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-600">{h.timeSlot || '—'}</td>
                    <td className="py-2.5 px-4">
                      <span className="font-bold text-slate-800">{h.subject?.name || 'Class Session'}</span>
                      <span className="block text-[10px] font-mono text-slate-400">{h.subject?.code || ''}</span>
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">{h.faculty?.name || 'Faculty'}</td>
                    <td className="py-2.5 px-4 text-slate-500 max-w-[180px] truncate">{h.topicCovered || '—'}</td>
                    <td className="py-2.5 px-4 text-right">
                      <span className={`px-3 py-1 rounded-full font-bold text-xs ${
                        h.status === 'Present' ? 'bg-emerald-100 text-emerald-700' :
                        h.status === 'Late' ? 'bg-amber-100 text-amber-700' :
                        'bg-rose-100 text-rose-700'
                      }`}>
                        {h.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {filteredHistory.length === 0 && (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-slate-400">No period attendance records match these filters.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : logView === 'daily' ? (
          <div className="divide-y divide-slate-100 text-xs">
            {Object.values(
              filteredHistory.reduce((acc, h) => {
                const ds = new Date(h.date).toISOString().split('T')[0];
                if (!acc[ds]) acc[ds] = { date: ds, present: 0, absent: 0, total: 0 };
                acc[ds].total += 1;
                if (h.status === 'Present' || h.status === 'Late') acc[ds].present += 1;
                else acc[ds].absent += 1;
                return acc;
              }, {})
            ).map((d) => {
              const pct = d.total > 0 ? ((d.present / d.total) * 100).toFixed(1) : '0.0';
              return (
                <div key={d.date} className="p-4 flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-slate-900">
                      {new Date(d.date).toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
                    </h4>
                    <p className="text-slate-500">Present: {d.present} • Absent: {d.absent} ({d.total} periods)</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full font-extrabold text-xs ${Number(pct) >= 75 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                    {pct}%
                  </span>
                </div>
              );
            })}
            {filteredHistory.length === 0 && (
              <p className="p-6 text-center text-slate-400">No date-wise attendance history available for this filter.</p>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {Object.values(
              filteredHistory.reduce((acc, h) => {
                const d = new Date(h.date);
                let key = '';
                if (logView === 'weekly') {
                  const ws = new Date(d);
                  ws.setDate(d.getDate() - d.getDay());
                  key = `Week of ${ws.toISOString().split('T')[0]}`;
                } else {
                  key = d.toLocaleString('default', { month: 'long', year: 'numeric' });
                }
                if (!acc[key]) acc[key] = { label: key, present: 0, total: 0 };
                acc[key].total += 1;
                if (h.status === 'Present' || h.status === 'Late') acc[key].present += 1;
                return acc;
              }, {})
            ).map((grp) => {
              const pct = grp.total > 0 ? ((grp.present / grp.total) * 100).toFixed(1) : '0.0';
              return (
                <div key={grp.label} className="p-4 flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-slate-800">{grp.label}</h4>
                    <p className="text-slate-400">{grp.present} / {grp.total} sessions attended</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full font-extrabold text-xs ${Number(pct) >= 75 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                    {pct}%
                  </span>
                </div>
              );
            })}
            {filteredHistory.length === 0 && (
              <p className="p-6 text-center text-slate-400">No attendance records available.</p>
            )}
          </div>
        )}
      </div>

      {/* Student Leave Requests & Application */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-extrabold text-slate-900 text-base">Leave Request Applications (Class Incharge Approval)</h3>
            <p className="text-xs text-slate-500">Submit Medical, OD, or Personal leave requests directly to your Class Incharge</p>
          </div>
        </div>

        {leaveMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
            {leaveMsg}
          </div>
        )}

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!leaveReason.trim()) return;
            setLeaveSaving(true);
            setLeaveMsg('');
            try {
              const res = await leaveAPI.create({
                leaveType,
                startDate: leaveStart,
                endDate: leaveEnd,
                reason: leaveReason
              });
              if (res.data?.success) {
                setLeaveMsg(res.data.message);
                setLeaveReason('');
                const refreshed = await leaveAPI.getAll();
                if (refreshed.data?.success) setLeaves(refreshed.data.data || []);
              }
            } catch (err) {
              setLeaveMsg(err.response?.data?.message || 'Unable to submit leave request.');
            } finally {
              setLeaveSaving(false);
            }
          }}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-100"
        >
          <select
            value={leaveType}
            onChange={(e) => setLeaveType(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold"
          >
            <option value="Medical">Medical Leave</option>
            <option value="Academic / OD">Academic / OD</option>
            <option value="Personal">Personal</option>
            <option value="Family">Family</option>
            <option value="Emergency">Emergency</option>
          </select>
          <input
            type="date"
            value={leaveStart}
            onChange={(e) => setLeaveStart(e.target.value)}
            required
            className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
          />
          <input
            type="date"
            value={leaveEnd}
            onChange={(e) => setLeaveEnd(e.target.value)}
            required
            className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
          />
          <button
            type="submit"
            disabled={leaveSaving || !leaveReason.trim()}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold"
          >
            {leaveSaving ? 'Submitting...' : 'Apply Leave'}
          </button>
          <input
            type="text"
            value={leaveReason}
            onChange={(e) => setLeaveReason(e.target.value)}
            placeholder="Reason for leave request..."
            required
            className="sm:col-span-4 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
          />
        </form>

        {leaves.length > 0 && (
          <div className="divide-y divide-slate-100 text-xs">
            {leaves.map((lv) => (
              <div key={lv._id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <span className="font-bold text-slate-900">{lv.leaveType}</span>
                  <span className="ml-2 text-slate-400">
                    {new Date(lv.startDate).toLocaleDateString()} – {new Date(lv.endDate).toLocaleDateString()} ({lv.totalDays}d)
                  </span>
                  <p className="text-slate-600 mt-0.5">{lv.reason}</p>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                    lv.status === 'Approved'
                      ? 'bg-emerald-100 text-emerald-700'
                      : lv.status === 'Rejected'
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {lv.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentAttendance;
