import React, { useState, useEffect } from 'react';
import { CalendarCheck, Plus, AlertTriangle, CheckCircle2, XCircle, Clock, Search, Filter, BarChart3 } from 'lucide-react';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import StatCard from '../../components/StatCard';
import AttendanceAnalyticsView from '../../components/AttendanceAnalyticsView';
import { attendanceAPI, departmentAPI, subjectAPI, studentAPI } from '../../services/api';
import { COLLEGE_HOURS, COLLEGE_PERIODS, getPeriodMeta } from '../../utils/collegeSchedule';

const AttendanceManagement = () => {
  const [records, setRecords] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [activeTab, setActiveTab] = useState('records');

  // Mark modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [classStudents, setClassStudents] = useState([]);
  const [studentStatuses, setStudentStatuses] = useState({});
  const [formDept, setFormDept] = useState('');
  const [formSubject, setFormSubject] = useState('');
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0]);
  const [formPeriod, setFormPeriod] = useState(1);
  const [formTimeSlot, setFormTimeSlot] = useState(getPeriodMeta(1).timeSlot);
  const [formTopic, setFormTopic] = useState('Unit 3: Algorithmic Complexity');
  const [submitting, setSubmitting] = useState(false);

  const fetchAttendance = async () => {
    setLoading(true);
    try {
      const res = await attendanceAPI.getAttendance({
        department: selectedDept || undefined,
        subject: selectedSubject || undefined,
        date: selectedDate || undefined,
        year: selectedYear || undefined,
        semester: selectedSemester || undefined,
        section: selectedSection || undefined
      });
      if (res.data.success) {
        setRecords(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchFilters = async () => {
    try {
      const [dRes, sRes] = await Promise.all([departmentAPI.getAll(), subjectAPI.getAll()]);
      if (dRes.data.success) setDepartments(dRes.data.data);
      if (sRes.data.success) setSubjects(sRes.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchFilters();
  }, []);

  useEffect(() => {
    fetchAttendance();
  }, [selectedDept, selectedSubject, selectedDate, selectedYear, selectedSemester, selectedSection]);

  const handleOpenMarkModal = async () => {
    const deptId = departments[0]?._id;
    const subId = subjects[0]?._id;
    setFormDept(deptId);
    setFormSubject(subId);
    setIsModalOpen(true);

    // Fetch students for Section A
    try {
      const sRes = await studentAPI.getAll({ department: deptId, semester: 5, limit: 30 });
      if (sRes.data.success) {
        setClassStudents(sRes.data.data);
        const initialStatus = {};
        sRes.data.data.forEach((s) => {
          initialStatus[s._id] = 'Present';
        });
        setStudentStatuses(initialStatus);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleStatus = (id) => {
    setStudentStatuses((prev) => ({
      ...prev,
      [id]: prev[id] === 'Present' ? 'Absent' : 'Present'
    }));
  };

  const handleMarkAll = (status) => {
    const updated = {};
    classStudents.forEach((s) => {
      updated[s._id] = status;
    });
    setStudentStatuses(updated);
  };

  const handleSaveAttendance = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const formattedRecords = classStudents.map((s) => ({
        student: s._id,
        status: studentStatuses[s._id] || 'Present',
        remarks: studentStatuses[s._id] === 'Absent' ? 'Absent recorded' : ''
      }));

      await attendanceAPI.mark({
        department: formDept,
        course: classStudents[0]?.course?._id || classStudents[0]?.course,
        semester: 5,
        section: 'A',
        subject: formSubject,
        date: formDate,
        periodNumber: formPeriod,
        timeSlot: formTimeSlot,
        topicCovered: formTopic,
        records: formattedRecords
      });

      setIsModalOpen(false);
      fetchAttendance();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit attendance');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      header: 'Session Date & Subject',
      render: (row) => (
        <div>
          <h4 className="font-bold text-slate-900">{row.subject?.name || 'Class Session'}</h4>
          <span className="text-[11px] text-slate-400 font-mono">
            {new Date(row.date).toLocaleDateString()} • {row.timeSlot}
          </span>
        </div>
      )
    },
    {
      header: 'Department & Class',
      render: (row) => (
        <div>
          <span className="font-semibold text-slate-800">{row.department?.name}</span>
          <span className="block text-[11px] text-slate-400">Sem {row.semester} ({row.section})</span>
        </div>
      )
    },
    {
      header: 'Faculty In-Charge',
      render: (row) => (
        <span className="text-xs font-medium text-slate-700">{row.faculty?.name || 'Faculty'}</span>
      )
    },
    {
      header: 'Attendance Ratio',
      render: (row) => {
        const pct = row.totalStudents > 0 ? ((row.presentCount / row.totalStudents) * 100).toFixed(0) : 0;
        return (
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-slate-900 text-xs">
                {row.presentCount} / {row.totalStudents} Present
              </span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${Number(pct) >= 75 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                {pct}%
              </span>
            </div>
            <div className="w-28 bg-slate-100 h-1.5 rounded-full mt-1.5 overflow-hidden">
              <div className="bg-brand-500 h-full rounded-full" style={{ width: `${pct}%` }}></div>
            </div>
          </div>
        );
      }
    }
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Attendance Management & Auditing</h1>
          <p className="text-xs text-slate-500 mt-0.5">Live classroom sessions, automatic condonation alerts, and daily records</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveTab('records')}
              className={`px-3 py-1.5 rounded-lg transition-all ${activeTab === 'records' ? 'bg-white text-brand-700 shadow-2xs' : 'text-slate-500 hover:text-slate-800'}`}
            >
              Daily Logs & Dept Summary
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('analytics')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 ${activeTab === 'analytics' ? 'bg-white text-brand-700 shadow-2xs' : 'text-slate-500 hover:text-slate-800'}`}
            >
              <BarChart3 className="w-3.5 h-3.5" /> Analytics & Charts
            </button>
          </div>

          <button
            onClick={handleOpenMarkModal}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-brand-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Mark Class Session</span>
          </button>
        </div>
      </div>

      {/* Attendance KPI Cards */}
      {(() => {
        const totalPresent = records.reduce((s, r) => s + (r.presentCount || 0), 0);
        const totalMarked = records.reduce((s, r) => s + (r.totalStudents || 0), 0);
        const overallRate = totalMarked > 0 ? ((totalPresent / totalMarked) * 100).toFixed(1) : '0.0';
        const lowSessions = records.filter((r) => (r.totalStudents ? (r.presentCount / r.totalStudents) * 100 < 75 : false)).length;
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Filtered Sessions" value={records.length} subtitle="Tracked class periods" icon={CalendarCheck} color="brand" />
            <StatCard title="Overall Attendance Rate" value={`${overallRate}%`} subtitle={`${totalPresent} / ${totalMarked} student-marks`} icon={CheckCircle2} color="emerald" />
            <StatCard title="Low Turnout Sessions" value={lowSessions} subtitle="Sessions under 75%" icon={AlertTriangle} color="rose" />
            <StatCard title="Departments Tracked" value={new Set(records.map((r) => r.department?._id || r.department).filter(Boolean)).size} subtitle="Active cohorts" icon={Clock} color="indigo" />
          </div>
        );
      })()}

      {activeTab === 'analytics' ? (
        <AttendanceAnalyticsView
          allowDepartmentFilter={true}
          allowClassFilters={true}
          showSubjectWise={true}
          showCharts={true}
          title="College-Wide Attendance Analytics & Trends"
        />
      ) : (
      <>
      {/* Department-Wise Attendance Summary & Daily Filter */}
      <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-xs flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
          <Filter className="w-4 h-4 text-slate-400" />
          <span>Filters:</span>
        </div>
        <select
          value={selectedDept}
          onChange={(e) => setSelectedDept(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold min-h-[38px]"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d._id} value={d._id}>{d.name} ({d.code})</option>
          ))}
        </select>
        <select
          value={selectedYear}
          onChange={(e) => { setSelectedYear(e.target.value); setSelectedSemester(''); }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold min-h-[38px]"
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
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold min-h-[38px]"
        >
          <option value="">All Semesters</option>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
            <option key={s} value={s}>Sem {s}</option>
          ))}
        </select>
        <select
          value={selectedSection}
          onChange={(e) => setSelectedSection(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold min-h-[38px]"
        >
          <option value="">All Sections</option>
          {['A', 'B', 'C'].map((sec) => (
            <option key={sec} value={sec}>Sec {sec}</option>
          ))}
        </select>
        <select
          value={selectedSubject}
          onChange={(e) => setSelectedSubject(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold min-h-[38px]"
        >
          <option value="">All Subjects</option>
          {subjects.map((s) => (
            <option key={s._id} value={s._id}>{s.name} ({s.code})</option>
          ))}
        </select>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold min-h-[38px]"
          title="Filter by Daily Date"
        />
        {(selectedDept || selectedSubject || selectedDate || selectedYear || selectedSemester || selectedSection) && (
          <button
            type="button"
            onClick={() => {
              setSelectedDept('');
              setSelectedSubject('');
              setSelectedDate('');
              setSelectedYear('');
              setSelectedSemester('');
              setSelectedSection('');
            }}
            className="px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl"
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Department-Wise Attendance Breakdown */}
      {records.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.values(
            records.reduce((acc, r) => {
              const code = r.department?.code || 'DEPT';
              const name = r.department?.name || 'Department';
              if (!acc[code]) acc[code] = { code, name, sessions: 0, present: 0, total: 0 };
              acc[code].sessions += 1;
              acc[code].present += r.presentCount || 0;
              acc[code].total += r.totalStudents || 0;
              return acc;
            }, {})
          ).map((d) => {
            const pct = d.total > 0 ? ((d.present / d.total) * 100).toFixed(1) : '0.0';
            return (
              <div key={d.code} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-xs">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono text-xs font-bold text-brand-600">{d.code}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${Number(pct) >= 75 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                    {pct}%
                  </span>
                </div>
                <h4 className="text-xs font-bold text-slate-800 truncate">{d.name}</h4>
                <p className="text-[11px] text-slate-400 mt-1">{d.sessions} sessions • {d.present}/{d.total} present</p>
              </div>
            );
          })}
        </div>
      )}

      <DataTable
        columns={columns}
        data={records}
        loading={loading}
        emptyMessage="No attendance sessions recorded yet"
      />
      </>
      )}

      {/* Mark Class Attendance Session Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Record Classroom Attendance Session"
        size="lg"
      >
        <form onSubmit={handleSaveAttendance} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Subject</label>
              <select
                value={formSubject}
                onChange={(e) => setFormSubject(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                {subjects.map((s) => (
                  <option key={s._id} value={s._id}>{s.name} ({s.code})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Session Date</label>
              <input
                type="date"
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Period ({COLLEGE_HOURS})</label>
              <select
                value={formPeriod}
                onChange={(e) => {
                  const pNum = Number(e.target.value) || 1;
                  setFormPeriod(pNum);
                  setFormTimeSlot(getPeriodMeta(pNum).timeSlot);
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              >
                {COLLEGE_PERIODS.map((p) => (
                  <option key={p.periodNumber} value={p.periodNumber}>
                    {p.label} ({p.compactTime})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Time Slot</label>
              <input
                type="text"
                value={formTimeSlot}
                onChange={(e) => setFormTimeSlot(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Topic Covered</label>
              <input
                type="text"
                value={formTopic}
                onChange={(e) => setFormTopic(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <span className="text-xs font-bold text-slate-800">
              Student Roster ({classStudents.length} enrolled)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleMarkAll('Present')}
                className="px-2.5 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg text-xs font-bold"
              >
                Mark All Present
              </button>
              <button
                type="button"
                onClick={() => handleMarkAll('Absent')}
                className="px-2.5 py-1 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-lg text-xs font-bold"
              >
                Mark All Absent
              </button>
            </div>
          </div>

          {/* Student Toggle List */}
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-2xl p-2 bg-slate-50/50 text-xs">
            {classStudents.map((stud) => {
              const status = studentStatuses[stud._id] || 'Present';
              const isPresent = status === 'Present';
              return (
                <div
                  key={stud._id}
                  onClick={() => handleToggleStatus(stud._id)}
                  className="p-2.5 flex items-center justify-between hover:bg-white rounded-xl cursor-pointer transition-colors"
                >
                  <div>
                    <h4 className="font-bold text-slate-900">{stud.name}</h4>
                    <span className="text-[11px] text-slate-400 font-mono">{stud.studentId}</span>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full font-bold text-xs flex items-center gap-1 ${
                      isPresent ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
                    }`}
                  >
                    {isPresent ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                    <span>{status}</span>
                  </span>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-slate-500 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-600/20"
            >
              {submitting ? 'Locking Attendance...' : 'Submit Session Attendance'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AttendanceManagement;
