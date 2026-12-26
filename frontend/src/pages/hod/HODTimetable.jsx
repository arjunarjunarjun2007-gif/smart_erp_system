import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Plus,
  Clock,
  MapPin,
  Trash2,
  Building2,
  Edit2,
  CheckCircle2,
  AlertCircle,
  GraduationCap,
  BookOpen
} from 'lucide-react';
import Modal from '../../components/Modal';
import { timetableAPI, subjectAPI, facultyAPI, departmentAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { COLLEGE_HOURS, COLLEGE_PERIODS, COLLEGE_BREAKS, DEFAULT_TIMES_BY_PERIOD, getPeriodMeta } from '../../utils/collegeSchedule';

const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const defaultTimesByPeriod = Object.fromEntries(
  Object.entries(DEFAULT_TIMES_BY_PERIOD).map(([k, v]) => [k, { start: v.startTime, end: v.endTime }])
);

const HODTimetable = () => {
  const { user } = useAuth();

  // Auto-resolve department info from user context
  const rawDeptId =
    (typeof user?.department === 'object' ? user?.department?._id : user?.department) ||
    (typeof user?.facultyProfile?.department === 'object'
      ? user?.facultyProfile?.department?._id
      : user?.facultyProfile?.department) ||
    '';

  const initialDeptName =
    (typeof user?.department === 'object' ? user?.department?.name : '') ||
    (typeof user?.facultyProfile?.department === 'object' ? user?.facultyProfile?.department?.name : '') ||
    (typeof user?.department === 'string' && user?.department.length < 30 ? user?.department : '');

  const initialDeptCode =
    (typeof user?.department === 'object' ? user?.department?.code : '') ||
    (typeof user?.facultyProfile?.department === 'object' ? user?.facultyProfile?.department?.code : '');

  const [departmentDetails, setDepartmentDetails] = useState(
    typeof user?.department === 'object' && user?.department?.name
      ? user.department
      : typeof user?.facultyProfile?.department === 'object' && user?.facultyProfile?.department?.name
      ? user.facultyProfile.department
      : null
  );

  const [subjects, setSubjects] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [selectedSem, setSelectedSem] = useState(5);
  const [selectedSec, setSelectedSec] = useState('A');
  const [activeDay, setActiveDay] = useState('Monday');
  const [timetables, setTimetables] = useState([]);
  const [loading, setLoading] = useState(true);

  // Notifications
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Add / Edit Slot Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [slotData, setSlotData] = useState({
    periodNumber: 1,
    startTime: '09:30 AM',
    endTime: '10:20 AM',
    subject: '',
    faculty: '',
    classroom: 'Lecture Hall 301',
    type: 'Lecture',
  });

  // Fetch full department details if not already loaded as object
  useEffect(() => {
    const fetchDeptDetails = async () => {
      try {
        const res = await departmentAPI.getAll();
        if (res.data?.success && Array.isArray(res.data.data)) {
          const matched = res.data.data.find(
            (d) =>
              (rawDeptId && d._id === rawDeptId) ||
              (user?.id && (d.hod === user.id || d.hod?._id === user.id)) ||
              (user?._id && (d.hod === user._id || d.hod?._id === user._id))
          );
          if (matched) {
            setDepartmentDetails(matched);
          } else if (rawDeptId) {
            setDepartmentDetails((prev) => prev || {
              _id: rawDeptId,
              name: initialDeptName || 'Department',
              code: initialDeptCode || 'DEPT',
            });
          }
        }
      } catch (err) {
        console.warn('Could not fetch departments for metadata:', err.message);
      }
    };

    fetchDeptDetails();
  }, [user, rawDeptId, initialDeptName, initialDeptCode]);

  const effectiveDeptId = departmentDetails?._id || rawDeptId;
  const effectiveDeptName = departmentDetails?.name || initialDeptName || 'Department';
  const effectiveDeptCode = departmentDetails?.code || initialDeptCode || '';

  // Fetch department-scoped subjects and faculty
  useEffect(() => {
    const fetchDeptResources = async () => {
      if (!effectiveDeptId) return;
      try {
        const [sRes, fRes] = await Promise.all([
          subjectAPI.getAll({ department: effectiveDeptId }),
          facultyAPI.getAll({ department: effectiveDeptId }),
        ]);
        if (sRes.data?.success) {
          setSubjects(sRes.data.data || []);
        }
        if (fRes.data?.success) {
          setFaculty(fRes.data.data || []);
        }
      } catch (err) {
        console.error('Failed to load department subjects or faculty:', err);
      }
    };

    fetchDeptResources();
  }, [effectiveDeptId]);

  // Fetch timetable slots for the selected semester and section
  const fetchTimetables = async () => {
    if (!effectiveDeptId) return;
    setLoading(true);
    try {
      const res = await timetableAPI.getTimetable({
        department: effectiveDeptId,
        semester: selectedSem,
        section: selectedSec,
      });
      if (res.data?.success) {
        setTimetables(res.data.data || []);
      }
    } catch (err) {
      console.error('Failed to load department timetables:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTimetables();
  }, [effectiveDeptId, selectedSem, selectedSec]);

  // Current day schedule doc and slots
  const currentDayDoc = timetables.find((t) => t.day === activeDay);
  const currentSlots = currentDayDoc?.slots || [];

  // Filter department-specific faculty
  const departmentFaculty = faculty.filter((f) => {
    if (!effectiveDeptId) return true;
    const fDeptId = f.department?._id || (typeof f.department === 'string' ? f.department : null);
    if (!fDeptId) return true;
    return fDeptId === effectiveDeptId;
  });

  // Filter department-specific subjects
  const departmentSubjects = subjects.filter((s) => {
    if (!effectiveDeptId) return true;
    const sDeptId = s.department?._id || (typeof s.department === 'string' ? s.department : null);
    if (!sDeptId) return true;
    return sDeptId === effectiveDeptId;
  });

  // Open modal to add a new slot
  const handleOpenAddSlot = () => {
    setEditingIndex(null);
    setErrorMsg('');
    const nextPeriod = Math.min(7, currentSlots.length + 1);
    const timing = defaultTimesByPeriod[nextPeriod] || getPeriodMeta(nextPeriod);

    // Default to subject matching selected semester if available, else first subject
    const matchingSubject =
      departmentSubjects.find((s) => Number(s.semester) === Number(selectedSem)) || departmentSubjects[0];
    const defaultFac = departmentFaculty[0];

    setSlotData({
      periodNumber: nextPeriod,
      startTime: timing.start || timing.startTime || '09:30 AM',
      endTime: timing.end || timing.endTime || '10:20 AM',
      subject: matchingSubject?._id || '',
      faculty: defaultFac?._id || '',
      classroom: 'Lecture Hall 301',
      type: 'Lecture',
    });
    setIsModalOpen(true);
  };

  // Open modal to edit an existing slot
  const handleOpenEditSlot = (slot, idx) => {
    setEditingIndex(idx);
    setErrorMsg('');
    const meta = getPeriodMeta(slot.periodNumber || idx + 1);
    setSlotData({
      periodNumber: slot.periodNumber || idx + 1,
      startTime: slot.startTime || meta.startTime,
      endTime: slot.endTime || meta.endTime,
      subject: slot.subject?._id || slot.subject || '',
      faculty: slot.faculty?._id || slot.faculty || '',
      classroom: slot.classroom || 'Lecture Hall 301',
      type: slot.type || 'Lecture',
    });
    setIsModalOpen(true);
  };

  // Auto-populate times when period number changes
  const handlePeriodNumberChange = (num) => {
    const period = Number(num);
    const timing = defaultTimesByPeriod[period];
    setSlotData((prev) => ({
      ...prev,
      periodNumber: period,
      ...(timing ? { startTime: timing.start, endTime: timing.end } : {}),
    }));
  };

  // Save new or updated slot
  const handleSaveSlot = async (e) => {
    e.preventDefault();
    if (!slotData.subject) {
      setErrorMsg('Please select a subject for this period slot.');
      return;
    }
    setFormLoading(true);
    setErrorMsg('');

    try {
      const formattedSlot = {
        periodNumber: Number(slotData.periodNumber) || (editingIndex !== null ? currentSlots[editingIndex]?.periodNumber : currentSlots.length + 1),
        startTime: slotData.startTime.trim(),
        endTime: slotData.endTime.trim(),
        subject: slotData.subject,
        faculty: slotData.faculty || undefined,
        classroom: slotData.classroom.trim() || 'Lecture Hall 301',
        type: slotData.type || 'Lecture',
      };

      let updatedSlots;
      if (editingIndex !== null) {
        updatedSlots = [...currentSlots];
        updatedSlots[editingIndex] = formattedSlot;
      } else {
        updatedSlots = [...currentSlots, formattedSlot];
      }

      // Sort slots by periodNumber ascending
      updatedSlots.sort((a, b) => (Number(a.periodNumber) || 0) - (Number(b.periodNumber) || 0));

      await timetableAPI.save({
        department: effectiveDeptId,
        course: departmentDetails?.courses?.[0] || undefined,
        semester: selectedSem,
        section: selectedSec,
        day: activeDay,
        slots: updatedSlots,
      });

      setIsModalOpen(false);
      setEditingIndex(null);
      setFeedbackMsg(
        editingIndex !== null
          ? 'Lecture period slot updated successfully.'
          : 'New lecture period slot added successfully.'
      );
      fetchTimetables();
      setTimeout(() => setFeedbackMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to save timetable slot.');
    } finally {
      setFormLoading(false);
    }
  };

  // Delete slot
  const handleDeleteSlot = async (slotIdx) => {
    const slotToDelete = currentSlots[slotIdx];
    const subjectTitle = slotToDelete?.subject?.name || `Period ${slotToDelete?.periodNumber || slotIdx + 1}`;
    if (window.confirm(`Delete "${subjectTitle}" period slot from ${activeDay}?`)) {
      try {
        const updatedSlots = currentSlots.filter((_, idx) => idx !== slotIdx);
        await timetableAPI.save({
          department: effectiveDeptId,
          course: departmentDetails?.courses?.[0] || undefined,
          semester: selectedSem,
          section: selectedSec,
          day: activeDay,
          slots: updatedSlots,
        });
        setFeedbackMsg('Period slot removed from schedule.');
        fetchTimetables();
        setTimeout(() => setFeedbackMsg(''), 4000);
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to delete period slot.');
      }
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-7xl mx-auto">
      {/* Alert Notifications */}
      {feedbackMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-semibold flex items-center gap-2 shadow-xs animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs font-semibold flex items-center gap-2 shadow-xs animate-fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Building2 className="w-4 h-4 text-brand-600" />
            <span className="text-xs font-bold text-brand-700 uppercase tracking-wider">
              Department Timetable Scheduler
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Academic Timetable Matrix
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Design instructional schedules, period allocations, faculty assignments, and venue mappings for{' '}
            <span className="font-semibold text-slate-700">{effectiveDeptName}</span>
          </p>
        </div>

        <button
          onClick={handleOpenAddSlot}
          className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-brand-600/20 transition-all self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Period Slot</span>
        </button>
      </div>

      {/* Class Selector Bar */}
      <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Department Locked Badge */}
          <div className="flex items-center gap-2 px-3 py-1.5 bg-brand-50 border border-brand-100/80 rounded-xl">
            <Building2 className="w-4 h-4 text-brand-600 shrink-0" />
            <span className="text-xs font-bold text-brand-900">{effectiveDeptName}</span>
            {effectiveDeptCode && (
              <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.2 bg-brand-200/70 text-brand-800 rounded">
                {effectiveDeptCode}
              </span>
            )}
          </div>

          <div className="h-5 w-px bg-slate-200 hidden sm:block" />

          {/* Semester Selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-slate-600">Semester:</span>
            <select
              value={selectedSem}
              onChange={(e) => setSelectedSem(Number(e.target.value))}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={s}>
                  Semester {s}
                </option>
              ))}
            </select>
          </div>

          {/* Section Selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-slate-600">Section:</span>
            <select
              value={selectedSec}
              onChange={(e) => setSelectedSec(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            >
              {['A', 'B', 'C'].map((sec) => (
                <option key={sec} value={sec}>
                  Section {sec}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Current Class Context Summary */}
        <div className="text-xs text-slate-500 font-medium">
          Target:{' '}
          <strong className="text-slate-800">
            {effectiveDeptCode || 'DEPT'} • Sem {selectedSem}-{selectedSec}
          </strong>{' '}
          ({currentSlots.length} {currentSlots.length === 1 ? 'period' : 'periods'} on {activeDay})
        </div>
      </div>

      {/* Day Selector Pill Tabs */}
      <div className="flex border-b border-slate-200 overflow-x-auto text-xs font-bold text-slate-500 scrollbar-none">
        {daysOfWeek.map((day) => {
          const dayDoc = timetables.find((t) => t.day === day);
          const count = dayDoc?.slots?.length || 0;
          const isActive = activeDay === day;
          return (
            <button
              key={day}
              onClick={() => setActiveDay(day)}
              className={`px-5 py-3 border-b-2 transition-all whitespace-nowrap flex items-center gap-2 cursor-pointer ${
                isActive
                  ? 'border-brand-600 text-brand-600 bg-brand-50/20 font-extrabold'
                  : 'border-transparent hover:text-slate-800 hover:border-slate-300'
              }`}
            >
              <span>{day}</span>
              {count > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                    isActive ? 'bg-brand-600 text-white' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Daily Slots Grid */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : currentSlots.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-100 text-center text-slate-400">
          <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-slate-50 flex items-center justify-center border border-slate-100">
            <Calendar className="w-8 h-8 text-slate-300" />
          </div>
          <h4 className="font-bold text-slate-700 text-base">No Lectures Scheduled for {activeDay}</h4>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            Click &quot;Add Period Slot&quot; to allocate subjects, faculty, and lecture halls for Semester{' '}
            {selectedSem} Section {selectedSec} on {activeDay}.
          </p>
          <button
            onClick={handleOpenAddSlot}
            className="mt-4 px-4 py-2 bg-brand-50 hover:bg-brand-100 text-brand-700 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border border-brand-200 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Period Slot</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {currentSlots.map((slot, idx) => {
            const subjectName = slot.subject?.name || (typeof slot.subject === 'string' ? 'Subject' : 'Unassigned Subject');
            const subjectCode = slot.subject?.code || '';
            const facultyName = slot.faculty?.name || 'Unassigned';

            return (
              <div
                key={idx}
                className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="px-2.5 py-0.5 bg-brand-50 text-brand-700 font-extrabold rounded-md text-[10px] tracking-wide">
                      Period {slot.periodNumber || idx + 1}
                    </span>
                    <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-slate-600 bg-slate-50 px-2 py-0.5 rounded-lg border border-slate-100">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        {slot.startTime} - {slot.endTime}
                      </span>
                    </div>
                  </div>

                  <h3 className="font-extrabold text-slate-900 text-base mt-2 mb-0.5 line-clamp-1" title={subjectName}>
                    {subjectName}
                  </h3>
                  {subjectCode && (
                    <span className="text-[11px] text-brand-600 font-mono font-bold">{subjectCode}</span>
                  )}

                  <div className="mt-3 space-y-1.5 text-xs text-slate-500 py-2.5 border-t border-slate-100">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-medium text-slate-700">{slot.classroom || 'Lecture Hall 301'}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>
                        Faculty: <strong className="text-slate-800 font-semibold">{facultyName}</strong>
                      </span>
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span
                    className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold ${
                      slot.type === 'Lab'
                        ? 'bg-indigo-100 text-indigo-700 border border-indigo-200'
                        : slot.type === 'Tutorial'
                        ? 'bg-amber-100 text-amber-800 border border-amber-200'
                        : 'bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    {slot.type || 'Lecture'}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEditSlot(slot, idx)}
                      className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors cursor-pointer"
                      title="Edit Slot"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteSlot(idx)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="Delete Slot"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Slot Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingIndex(null);
        }}
        title={editingIndex !== null ? `Edit Period Slot for ${activeDay}` : `Add Period Slot for ${activeDay}`}
      >
        <form onSubmit={handleSaveSlot} className="space-y-4">
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Department Indicator */}
          <div className="p-3 bg-brand-50/60 border border-brand-100 rounded-xl flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-brand-600" />
              <span className="font-bold text-brand-900">{effectiveDeptName}</span>
            </div>
            <span className="text-[11px] font-bold text-brand-700">
              Sem {selectedSem} • Sec {selectedSec}
            </span>
          </div>

          {/* Period Number and Times */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Period (9:30 AM - 4:45 PM)
              </label>
              <select
                value={slotData.periodNumber}
                onChange={(e) => handlePeriodNumberChange(e.target.value)}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              >
                {COLLEGE_PERIODS.map((p) => (
                  <option key={p.periodNumber} value={p.periodNumber}>
                    {p.label} • {p.session} ({p.compactTime})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Start Time
              </label>
              <input
                type="text"
                value={slotData.startTime}
                onChange={(e) => setSlotData({ ...slotData, startTime: e.target.value })}
                placeholder="09:30 AM"
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                End Time
              </label>
              <input
                type="text"
                value={slotData.endTime}
                onChange={(e) => setSlotData({ ...slotData, endTime: e.target.value })}
                placeholder="10:20 AM"
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
          </div>
          <div className="text-[10px] text-slate-500 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2">
            Bell Timings ({COLLEGE_HOURS}): {COLLEGE_BREAKS.map((b) => `${b.label} ${b.timeSlot} (${b.duration})`).join(' • ')}
          </div>

          {/* Subject Dropdown */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Subject
            </label>
            <select
              value={slotData.subject}
              onChange={(e) => setSlotData({ ...slotData, subject: e.target.value })}
              required
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            >
              <option value="">-- Select Subject --</option>
              {departmentSubjects.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name} ({s.code}) {s.semester ? `• Sem ${s.semester}` : ''}
                </option>
              ))}
            </select>
            {departmentSubjects.length === 0 && (
              <p className="text-[11px] text-amber-600 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                No subjects found for this department. Please create subjects in Admin console.
              </p>
            )}
          </div>

          {/* Department Faculty Dropdown */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Faculty Member (Department Faculty)
            </label>
            <select
              value={slotData.faculty}
              onChange={(e) => setSlotData({ ...slotData, faculty: e.target.value })}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            >
              <option value="">-- Unassigned / TBA --</option>
              {departmentFaculty.map((f) => (
                <option key={f._id} value={f._id}>
                  {f.name} {f.designation ? `(${f.designation})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Classroom / Lab & Period Type */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Classroom / Venue
              </label>
              <input
                type="text"
                value={slotData.classroom}
                onChange={(e) => setSlotData({ ...slotData, classroom: e.target.value })}
                placeholder="e.g. LH-301 or Lab 2"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Period Type
              </label>
              <select
                value={slotData.type}
                onChange={(e) => setSlotData({ ...slotData, type: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              >
                <option value="Lecture">Lecture</option>
                <option value="Lab">Lab</option>
                <option value="Tutorial">Tutorial</option>
                <option value="Seminar">Seminar</option>
              </select>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setIsModalOpen(false);
                setEditingIndex(null);
              }}
              className="px-4 py-2 text-slate-500 hover:text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={formLoading}
              className="px-5 py-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-600/20 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              {formLoading && (
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              )}
              <span>{editingIndex !== null ? 'Update Period' : 'Save Period'}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default HODTimetable;
