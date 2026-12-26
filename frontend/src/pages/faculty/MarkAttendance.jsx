import React, { useState, useEffect } from 'react';
import { CalendarCheck, CheckCircle2, XCircle, Users, Clock, AlertTriangle, Save } from 'lucide-react';
import AttendanceAnalyticsView from '../../components/AttendanceAnalyticsView';
import { studentAPI, subjectAPI, attendanceAPI, dashboardAPI, timetableAPI } from '../../services/api';
import { COLLEGE_HOURS, COLLEGE_PERIODS, getPeriodMeta } from '../../utils/collegeSchedule';

const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const MarkAttendance = () => {
  const [facultyStats, setFacultyStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [studentStatuses, setStudentStatuses] = useState({});
  const [classTimetables, setClassTimetables] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedSemester, setSelectedSemester] = useState(5);
  const [selectedSection, setSelectedSection] = useState('A');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [periodNumber, setPeriodNumber] = useState(1);
  const [timeSlot, setTimeSlot] = useState(getPeriodMeta(1).timeSlot);
  const [topicCovered, setTopicCovered] = useState('Unit 3: Design Analysis & Laboratory Exercise');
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

        // Fetch students & timetable for this department / semester / section
        const deptId = fRes.data.faculty?.department?._id;
        const [sRes, tRes] = await Promise.all([
          studentAPI.getAll({
            department: deptId,
            semester: selectedSemester,
            section: selectedSection,
            limit: 60
          }),
          timetableAPI.getTimetable({
            department: deptId,
            semester: selectedSemester,
            section: selectedSection
          }).catch(() => ({ data: { success: false } }))
        ]);
        if (sRes.data.success) {
          setStudents(sRes.data.data);
          const initial = {};
          sRes.data.data.forEach(s => { initial[s._id] = 'Present'; });
          setStudentStatuses(initial);
        }
        if (tRes.data?.success) {
          setClassTimetables(tRes.data.data || []);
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
  }, [selectedSemester, selectedSection]);

  const getScheduledSlotForPeriod = (pNum, dateStr) => {
    if (!dateStr || classTimetables.length === 0) return null;
    const d = new Date(`${dateStr}T12:00:00`);
    const dayName = dayNames[d.getDay()];
    const dayDoc = classTimetables.find((tt) => tt.day === dayName);
    if (!dayDoc?.slots?.length) return null;
    return dayDoc.slots.find((sl) => Number(sl.periodNumber) === Number(pNum)) || null;
  };

  const handlePeriodChange = (nextPeriod) => {
    const pNum = Number(nextPeriod) || 1;
    const meta = getPeriodMeta(pNum);
    setPeriodNumber(pNum);
    setTimeSlot(meta.timeSlot);
    const matchedSlot = getScheduledSlotForPeriod(pNum, date);
    if (matchedSlot?.subject?._id || matchedSlot?.subject) {
      const subId = matchedSlot.subject?._id || matchedSlot.subject;
      const assignedIds = (facultyStats?.faculty?.assignedSubjects || []).map((s) => s._id);
      if (assignedIds.length === 0 || assignedIds.includes(subId)) {
        setSelectedSubject(subId);
      }
    }
  };

  const activeScheduledSlot = getScheduledSlotForPeriod(periodNumber, date);

  const handleToggle = (id) => {
    setStudentStatuses(prev => ({
      ...prev,
      [id]: prev[id] === 'Present' ? 'Absent' : 'Present'
    }));
  };

  const handleMarkAll = (status) => {
    const updated = {};
    students.forEach(s => { updated[s._id] = status; });
    setStudentStatuses(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccessMsg('');
    try {
      const records = students.map(s => ({
        student: s._id,
        status: studentStatuses[s._id] || 'Present',
        remarks: studentStatuses[s._id] === 'Absent' ? 'Marked absent by course instructor' : ''
      }));

      const res = await attendanceAPI.mark({
        department: facultyStats?.faculty?.department?._id,
        course: students[0]?.course?._id || students[0]?.course,
        semester: selectedSemester,
        section: selectedSection,
        subject: selectedSubject,
        date,
        periodNumber,
        timeSlot,
        topicCovered,
        records
      });

      if (res.data.success) {
        setSuccessMsg(`Period ${periodNumber} (${timeSlot}) attendance for ${students.length} students recorded successfully!`);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit attendance');
    } finally {
      setSubmitting(false);
    }
  };

  const presentCount = Object.values(studentStatuses).filter(v => v === 'Present').length;
  const absentCount = Object.values(studentStatuses).filter(v => v === 'Absent').length;

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Record Class Attendance</h1>
        <p className="text-xs text-slate-500 mt-0.5">Submit daily student presence logs and update institutional eligibility tracking</p>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Session Configuration Card */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
          <h3 className="font-extrabold text-slate-800 text-sm">Class Session Details</h3>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Subject</label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
              >
                {facultyStats?.faculty?.assignedSubjects?.map((s) => (
                  <option key={s._id} value={s._id}>{s.name} ({s.code})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Semester</label>
              <select
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>Semester {s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Section</label>
              <select
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
              >
                <option value="A">Section A</option>
                <option value="B">Section B</option>
                <option value="C">Section C</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Session Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
              />
            </div>
          </div>

          {/* Period-Wise & Time-Wise Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Period ({COLLEGE_HOURS})
              </label>
              <select
                value={periodNumber}
                onChange={(e) => handlePeriodChange(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
              >
                {COLLEGE_PERIODS.map((p) => (
                  <option key={p.periodNumber} value={p.periodNumber}>
                    {p.label} • {p.session} ({p.timeSlot})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Period Time Slot</label>
              <input
                type="text"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono font-semibold text-slate-700"
              />
            </div>

            <div className="flex flex-col justify-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Scheduled Subject Match</span>
              {activeScheduledSlot ? (
                <div className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                  {activeScheduledSlot.subject?.name || 'Scheduled'} ({activeScheduledSlot.subject?.code || `P${periodNumber}`})
                </div>
              ) : (
                <div className="text-xs font-medium text-slate-500 bg-white border border-slate-200 rounded-xl px-3 py-2">
                  Period {periodNumber} • Manual Subject Selection
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Topic Covered</label>
            <input
              type="text"
              value={topicCovered}
              onChange={(e) => setTopicCovered(e.target.value)}
              placeholder="e.g. Asymptotic Notation and Merge Sort Recurrence"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>
        </div>

        {/* Live Attendance Ratio Counter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-slate-100 rounded-2xl text-xs">
          <div className="flex items-center gap-4">
            <span className="font-extrabold text-slate-800">
              Total Enrolled: {students.length}
            </span>
            <span className="text-emerald-700 font-bold bg-emerald-100 px-2 py-0.5 rounded">
              Present: {presentCount}
            </span>
            <span className="text-rose-700 font-bold bg-rose-100 px-2 py-0.5 rounded">
              Absent: {absentCount}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleMarkAll('Present')}
              className="px-3 py-1 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 transition-colors"
            >
              All Present
            </button>
            <button
              type="button"
              onClick={() => handleMarkAll('Absent')}
              className="px-3 py-1 bg-rose-600 text-white rounded-lg text-xs font-bold hover:bg-rose-700 transition-colors"
            >
              All Absent
            </button>
          </div>
        </div>

        {/* Student Presence Toggle Grid */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden divide-y divide-slate-100">
          {students.map((stud) => {
            const status = studentStatuses[stud._id] || 'Present';
            const isPresent = status === 'Present';

            return (
              <div
                key={stud._id}
                onClick={() => handleToggle(stud._id)}
                className="p-4 flex items-center justify-between hover:bg-slate-50 cursor-pointer transition-all touch-card min-h-[56px] select-none"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-2xl flex items-center justify-center font-black text-xs text-white shadow-xs ${isPresent ? 'bg-emerald-500 shadow-emerald-500/30' : 'bg-rose-500 shadow-rose-500/30'}`}>
                    {stud.name?.[0]}
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 leading-tight">{stud.name}</h4>
                    <p className="text-xs text-slate-400 font-mono">{stud.studentId}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`px-3 py-1 rounded-full font-extrabold text-xs flex items-center gap-1.5 ${
                      isPresent ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {isPresent ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                    <span>{status}</span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-8 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-2xl text-xs font-extrabold shadow-lg shadow-brand-600/30 flex items-center gap-2 transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{submitting ? 'Locking Record...' : 'Submit Class Attendance'}</span>
          </button>
        </div>
      </form>

      <AttendanceAnalyticsView
        departmentId={facultyStats?.faculty?.department?._id || ''}
        allowClassFilters={true}
        showSubjectWise={true}
        showCharts={true}
        title="Faculty Student Attendance Analytics (Daily / Weekly / Monthly / Subject-Wise / Overall %)"
      />
    </div>
  );
};

export default MarkAttendance;
