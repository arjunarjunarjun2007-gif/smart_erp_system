import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  BookMarked,
  CreditCard,
  Briefcase,
  Clock,
  Sparkles,
  AlertTriangle,
  ArrowRight,
  Bot,
  MapPin
} from 'lucide-react';
import StatCard from '../../components/StatCard';
import PerformancePredictionCard from '../../components/PerformancePredictionCard';
import PlacementReadinessWidget from '../../components/PlacementReadinessWidget';
import FeePaymentModal from '../../components/FeePaymentModal';
import AnnouncementFeedBanner from '../../components/AnnouncementFeedBanner';
import { dashboardAPI, placementAPI } from '../../services/api';

const StudentDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedFeeForPay, setSelectedFeeForPay] = useState(null);
  const [applyingDriveId, setApplyingDriveId] = useState(null);
  const [applySuccessMsg, setApplySuccessMsg] = useState('');

  const fetchStudentDashboard = async () => {
    try {
      const res = await dashboardAPI.getStudentStats();
      if (res.data.success) {
        setData(res.data);
      }
    } catch (err) {
      console.error('Failed to load student dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudentDashboard();
  }, []);

  const handleApplyDrive = async (driveId) => {
    setApplyingDriveId(driveId);
    setApplySuccessMsg('');
    try {
      const res = await placementAPI.apply(driveId);
      if (res.data.success) {
        setApplySuccessMsg(res.data.message);
        fetchStudentDashboard();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to apply.');
    } finally {
      setApplyingDriveId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const student = data?.student || {};
  const stats = data?.stats || {};
  const feeSummary = stats.feeSummary || { totalFees: 0, paidFees: 0, pendingFees: 0 };
  const todayTimetable = stats.todayTimetable || [];
  const recentMarks = stats.recentMarks || [];
  const eligibleDrives = stats.eligibleDrives || [];
  const overallAtt = stats.overallAttendance || student.academicProfile?.overallAttendance || 85;
  const isAttendanceLow = overallAtt < 75;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Student Welcome Banner */}
      <div className="bg-gradient-to-r from-navy-950 via-slate-900 to-brand-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 rounded-full text-xs font-semibold text-brand-300 border border-white/10">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Student Portal
            </div>
            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
              student.residenceType === 'Hosteller' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/30' : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
            }`}>
              {student.residenceType === 'Hosteller' ? '🏠 Hosteller' : '🚌 Day Scholar'}
            </span>
            {student.admissionQuota === '7.5' || student.isFeeExempted ? (
              <div className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 rounded-full text-xs font-extrabold">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                7.5% Govt Free Scheme
              </div>
            ) : student.admissionQuota === 'MQ' ? (
              <div className="inline-flex items-center px-2.5 py-1 bg-purple-500/20 text-purple-300 border border-purple-400/30 rounded-full text-xs font-bold">
                Management Quota (MQ)
              </div>
            ) : (
              <div className="inline-flex items-center px-2.5 py-1 bg-blue-500/20 text-blue-300 border border-blue-400/30 rounded-full text-xs font-bold">
                Government Quota (GQ)
              </div>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Hi, {student.name || 'Student'} 👋
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
            {student.studentId} • {student.course?.name || 'B.Tech CSE'} • Sem {student.semester} ({student.section})
          </p>
        </div>

        <div className="flex items-center gap-3 relative z-10 shrink-0">
          <Link
            to="/student/attendance"
            className="px-4 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-600/30 flex items-center gap-1.5 transition-all"
          >
            <CalendarCheck className="w-4 h-4" />
            <span>Attendance Log</span>
          </Link>
          <Link
            to="/student/chatbot"
            className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
          >
            <Bot className="w-4 h-4 text-emerald-400" />
            <span>AI Assistant</span>
          </Link>
        </div>
      </div>

      {/* Low Attendance Critical Alert */}
      {isAttendanceLow && (
        <div className="p-4 bg-rose-500/10 border border-rose-300/60 rounded-2xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-rose-500 text-white rounded-xl">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-rose-950">Statutory Attendance Warning ({overallAtt}%)</h4>
              <p className="text-xs text-rose-800">
                Your attendance is below the mandatory 75% cutoff. You must attend upcoming theory and lab lectures to avoid examination condonation penalties.
              </p>
            </div>
          </div>
          <Link
            to="/student/attendance"
            className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shrink-0"
          >
            View Subject Deficits
          </Link>
        </div>
      )}

      {/* Application Success Feedback */}
      {applySuccessMsg && (
        <div className="p-4 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl text-xs font-semibold">
          {applySuccessMsg}
        </div>
      )}

      {/* Core Student KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Overall Attendance"
          value={`${overallAtt}%`}
          subtitle={isAttendanceLow ? 'Below 75% threshold' : 'Optimal regular attendance'}
          icon={CalendarCheck}
          color={isAttendanceLow ? 'rose' : 'emerald'}
        />
        <StatCard
          title="Cumulative CGPA"
          value={student.academicProfile?.cgpa || 8.0}
          subtitle={`Arrears standing: ${student.academicProfile?.arrears || 0}`}
          icon={BookMarked}
          color="indigo"
        />
        <StatCard
          title="Pending Dues"
          value={`₹${(feeSummary.pendingFees || 0).toLocaleString()}`}
          subtitle={
            feeSummary.pendingFees === 0
              ? 'All dues settled'
              : student.admissionQuota === '7.5' || student.isFeeExempted
              ? '7.5% Scheme (Placement fee payable)'
              : 'Click to pay online'
          }
          icon={CreditCard}
          color={feeSummary.pendingFees > 0 ? 'amber' : 'emerald'}
        />
        <StatCard
          title="Today's Lectures"
          value={todayTimetable.length || 0}
          subtitle="Scheduled classes"
          icon={Clock}
          color="purple"
        />
      </div>

      {/* AI Intelligence Modules Row: Performance Predictor + Placement Readiness */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PerformancePredictionCard studentId={student._id} />
        <PlacementReadinessWidget studentId={student._id} />
      </div>

      {/* College & Department Announcements */}
      <AnnouncementFeedBanner title="College & Department Announcements" />

      {/* Today's Timetable & Recent Marks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Today's Timetable */}
        <div className="lg:col-span-6 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Today's Class Schedule</h3>
              <p className="text-xs text-slate-400">Class periods for today</p>
            </div>
            <Link to="/student/timetable" className="text-xs text-brand-600 font-bold hover:underline">
              Weekly Timetable →
            </Link>
          </div>

          {todayTimetable.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No scheduled lectures today.</p>
          ) : (
            <div className="space-y-3">
              {todayTimetable.map((slot, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono font-bold text-slate-700">{slot.startTime} - {slot.endTime}</span>
                      <span className="px-1.5 py-0.5 bg-slate-200 text-slate-700 rounded font-semibold text-[10px]">
                        Period {slot.periodNumber || idx + 1}
                      </span>
                    </div>
                    <h4 className="font-bold text-slate-900">{slot.subject?.name}</h4>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      {slot.classroom} • {slot.faculty?.name}
                    </p>
                  </div>
                  <span className={`px-2 py-1 rounded-lg text-[10px] font-bold ${slot.type === 'Lab' ? 'bg-indigo-100 text-indigo-700' : 'bg-brand-50 text-brand-700'}`}>
                    {slot.type || 'Lecture'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Evaluated Marks */}
        <div className="lg:col-span-6 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Recent Evaluated Marks</h3>
              <p className="text-xs text-slate-400">Continuous assessments & assignments</p>
            </div>
            <Link to="/student/marks" className="text-xs text-brand-600 font-bold hover:underline">
              Report Card →
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {recentMarks.map((m) => (
              <div key={m._id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <h4 className="font-bold text-slate-800">{m.subject?.name}</h4>
                  <p className="text-slate-400">{m.examType} • {m.subject?.code}</p>
                </div>
                <div className="text-right">
                  <span className="font-extrabold text-slate-900">{m.marksObtained} / {m.maxMarks}</span>
                  <span className="block text-[11px] font-bold text-brand-600">
                    Grade {m.grade} ({m.percentage}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Open Campus Placement Drives */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Campus Placement Drives (Open to Apply)</h3>
              <p className="text-xs text-slate-400">Apply to any active recruiting company in 1 click</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={async () => {
                setApplyingDriveId('ALL');
                setApplySuccessMsg('');
                try {
                  const res = await placementAPI.applyAll();
                  if (res.data?.success) {
                    setApplySuccessMsg(res.data.message);
                    fetchStudentDashboard();
                  }
                } catch (err) {
                  alert(err.response?.data?.message || 'Failed to apply to all drives.');
                } finally {
                  setApplyingDriveId(null);
                }
              }}
              disabled={applyingDriveId === 'ALL' || eligibleDrives.length === 0}
              className="px-3 py-1.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-xs transition-all"
            >
              {applyingDriveId === 'ALL' ? 'Applying...' : 'Apply All Companies'}
            </button>
            <Link to="/student/placements" className="text-xs text-brand-600 font-bold hover:underline">
              All Drives & Companies →
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {eligibleDrives.map((d) => (
            <div
              key={d._id}
              className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <h4 className="font-bold text-slate-900 text-sm">{d.company?.name}</h4>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    d.isCriteriaMatch !== false ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {d.isCriteriaMatch !== false ? 'Eligible' : 'Open to Apply'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mb-2">{d.jobRole}</p>
                <div className="text-xs space-y-1 text-slate-600">
                  <p>Package: <strong className="text-emerald-600 font-extrabold">{d.salaryPackage} LPA</strong></p>
                  <p className="text-[11px] text-slate-400">Deadline: {new Date(d.applicationDeadline).toLocaleDateString()}</p>
                </div>
              </div>

              <button
                onClick={() => handleApplyDrive(d._id)}
                disabled={applyingDriveId === d._id || applyingDriveId === 'ALL'}
                className="mt-4 w-full py-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-xs transition-all"
              >
                {applyingDriveId === d._id ? 'Submitting...' : '1-Click Apply'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Fee Payment Modal */}
      {selectedFeeForPay && (
        <FeePaymentModal
          isOpen={!!selectedFeeForPay}
          onClose={() => setSelectedFeeForPay(null)}
          fee={selectedFeeForPay}
          onPaymentSuccess={() => {
            fetchStudentDashboard();
          }}
        />
      )}
    </div>
  );
};

export default StudentDashboard;
