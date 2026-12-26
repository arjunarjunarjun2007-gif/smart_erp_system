import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Grid3X3,
  LayoutList,
  Plus,
  Trash2,
  Edit2,
  GraduationCap,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Building2,
  Sparkles
} from 'lucide-react';
import Modal from '../../components/Modal';
import { timetableAPI, subjectAPI, facultyAPI, departmentAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { COLLEGE_HOURS, COLLEGE_PERIODS, COLLEGE_BREAKS, DEFAULT_TIMES_BY_PERIOD, getPeriodMeta } from '../../utils/collegeSchedule';

const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const defaultTimesByPeriod = Object.fromEntries(
  Object.entries(DEFAULT_TIMES_BY_PERIOD).map(([k, v]) => [k, { start: v.startTime, end: v.endTime }])
);

const FacultyTimetable = () => {
  const { user } = useAuth();

  // Mode: 'my-schedule' | 'class-scheduler'
  const [activeTab, setActiveTab] = useState('class-scheduler');

  // --- MY SCHEDULE STATE ---
  const [timetables, setTimetables] = useState([]);
  const [activeDay, setActiveDay] = useState('Monday');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'matrix'
  const [loadingSchedule, setLoadingSchedule] = useState(true);

  // --- SCHEDULER STATE ---
  const initialSem = user?.assignedClass?.semester || 5;
  const initialSec = user?.assignedClass?.section || 'A';
  const [selectedSem, setSelectedSem] = useState(initialSem);
  const [selectedSec, setSelectedSec] = useState(initialSec);
  const [schedulerDay, setSchedulerDay] = useState('Monday');
  const [classList, setClassList] = useState([]);
  const [loadingClass, setLoadingClass] = useState(false);

  // Metadata for dropdowns
  const [subjects, setSubjects] = useState([]);
  const [facultyMembers, setFacultyMembers] = useState([]);
  const [departmentDetails, setDepartmentDetails] = useState(null);

  // Slot Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [slotData, setSlotData] = useState({
    periodNumber: 1,
    startTime: '09:30 AM',
    endTime: '10:20 AM',
    subject: '',
    faculty: '',
    classroom: 'Lecture Hall 301',
    type: 'Lecture',
  });

  // Effective Department ID
  const effectiveDeptId =
    (typeof user?.department === 'object' ? user?.department?._id : user?.department) ||
    (typeof user?.facultyProfile?.department === 'object'
      ? user?.facultyProfile?.department?._id
      : user?.facultyProfile?.department) ||
    user?.assignedClass?.department ||
    '';

  // 1. Fetch faculty's personal teaching schedule
  const fetchMySchedule = async () => {
    setLoadingSchedule(true);
    try {
      const res = await timetableAPI.getFacultyWeekly();
      if (res.data.success) {
        setTimetables(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load faculty schedule:', err);
    } finally {
      setLoadingSchedule(false);
    }
  };

  // 2. Fetch class timetable for the scheduler
  const fetchClassTimetable = async () => {
    setLoadingClass(true);
    try {
      const params = {
        semester: selectedSem,
        section: selectedSec,
      };
      if (effectiveDeptId) params.department = effectiveDeptId;
      const res = await timetableAPI.getTimetable(params);
      if (res.data.success) {
        setClassList(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load class timetable:', err);
    } finally {
      setLoadingClass(false);
    }
  };

  // 3. Load department subjects and faculty members
  useEffect(() => {
    const loadMetadata = async () => {
      try {
        const [subRes, facRes, deptRes] = await Promise.all([
          subjectAPI.getAll(effectiveDeptId ? { department: effectiveDeptId } : {}),
          facultyAPI.getAll(effectiveDeptId ? { department: effectiveDeptId } : {}),
          departmentAPI.getAll(),
        ]);
        if (subRes.data.success) setSubjects(subRes.data.data || []);
        if (facRes.data.success) setFacultyMembers(facRes.data.data || []);
        if (deptRes.data?.success && Array.isArray(deptRes.data.data)) {
          const matched = deptRes.data.data.find(
            (d) => d._id === effectiveDeptId || d.code === user?.department?.code
          );
          if (matched) setDepartmentDetails(matched);
        }
      } catch (err) {
        console.error('Failed to load timetable metadata:', err);
      }
    };

    fetchMySchedule();
    loadMetadata();
  }, [effectiveDeptId]);

  useEffect(() => {
    fetchClassTimetable();
  }, [selectedSem, selectedSec, schedulerDay, effectiveDeptId]);

  // Derived current day doc & slots for class scheduler
  const currentClassDayDoc = classList.find((c) => c.day === schedulerDay);
  const currentSlots = currentClassDayDoc?.slots || [];

  // Derived personal schedule slots for active day
  const currentDaySchedules = timetables.filter((t) => t.day === activeDay);
  const personalSlots = [];
  currentDaySchedules.forEach((tt) => {
    tt.slots?.forEach((s) => {
      personalSlots.push({
        ...s,
        department: tt.department?.name,
        semester: tt.semester,
        section: tt.section,
      });
    });
  });

  // Open modal to add period slot
  const handleOpenAddSlot = () => {
    setEditingIndex(null);
    setErrorMsg('');
    const nextPeriod = Math.min(7, currentSlots.length + 1);
    const timing = defaultTimesByPeriod[nextPeriod] || getPeriodMeta(nextPeriod);

    const matchingSubject =
      subjects.find((s) => Number(s.semester) === Number(selectedSem)) || subjects[0];
    const defaultFaculty = facultyMembers[0];

    setSlotData({
      periodNumber: nextPeriod,
      startTime: timing.start || timing.startTime || '09:30 AM',
      endTime: timing.end || timing.endTime || '10:20 AM',
      subject: matchingSubject?._id || '',
      faculty: defaultFaculty?._id || '',
      classroom: 'Lecture Hall 301',
      type: 'Lecture',
    });
    setIsModalOpen(true);
  };

  // Open modal to edit period slot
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

  // Period number timing helper
  const handlePeriodNumberChange = (num) => {
    const period = Number(num);
    const timing = defaultTimesByPeriod[period];
    setSlotData((prev) => ({
      ...prev,
      periodNumber: period,
      ...(timing ? { startTime: timing.start, endTime: timing.end } : {}),
    }));
  };

  // Save new or updated period slot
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

      updatedSlots.sort((a, b) => (Number(a.periodNumber) || 0) - (Number(b.periodNumber) || 0));

      await timetableAPI.save({
        department: effectiveDeptId,
        course: departmentDetails?.courses?.[0] || undefined,
        semester: selectedSem,
        section: selectedSec,
        day: schedulerDay,
        slots: updatedSlots,
      });

      setIsModalOpen(false);
      setEditingIndex(null);
      setFeedbackMsg(
        editingIndex !== null
          ? 'Period slot updated successfully and synchronized to student portals.'
          : 'Period slot scheduled successfully! Students can now view this in their timetable.'
      );
      fetchClassTimetable();
      fetchMySchedule();
      setTimeout(() => setFeedbackMsg(''), 4500);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to save timetable slot.');
    } finally {
      setFormLoading(false);
    }
  };

  // Delete a period slot
  const handleDeleteSlot = async (slotIdx) => {
    if (!window.confirm('Are you sure you want to remove this period slot from the timetable?')) return;
    try {
      const updatedSlots = currentSlots.filter((_, idx) => idx !== slotIdx);
      await timetableAPI.save({
        department: effectiveDeptId,
        course: departmentDetails?.courses?.[0] || undefined,
        semester: selectedSem,
        section: selectedSec,
        day: schedulerDay,
        slots: updatedSlots,
      });
      setFeedbackMsg('Period slot removed from schedule.');
      fetchClassTimetable();
      fetchMySchedule();
      setTimeout(() => setFeedbackMsg(''), 3000);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete slot.');
    }
  };

  const deptDisplayName =
    user?.department?.name ||
    user?.facultyProfile?.department?.name ||
    departmentDetails?.name ||
    'Department';

  return (
    <div className="space-y-6 animate-fade-in max-w-6xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Building2 className="w-4 h-4 text-brand-600" />
            <span className="text-xs font-bold text-brand-700 uppercase tracking-wider">
              {deptDisplayName}
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Faculty Timetable & Class Scheduler
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Schedule lecture periods and synchronize live weekly timetable matrices for students
          </p>
        </div>

        {/* Tab Toggle: Schedule Classes vs My Schedule */}
        <div className="flex items-center p-1 bg-slate-100 border border-slate-200 rounded-2xl self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('class-scheduler')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all min-h-[38px] ${
              activeTab === 'class-scheduler'
                ? 'bg-brand-600 text-white shadow-md shadow-brand-600/20'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Schedule Class Timetable</span>
          </button>
          <button
            onClick={() => setActiveTab('my-schedule')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all min-h-[38px] ${
              activeTab === 'my-schedule'
                ? 'bg-brand-600 text-white shadow-md shadow-brand-600/20'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>My Teaching Schedule</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedbackMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-2.5 text-xs text-emerald-800 font-bold animate-fade-in shadow-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODE 1: CLASS TIMETABLE SCHEDULER                        */}
      {/* ======================================================== */}
      {activeTab === 'class-scheduler' && (
        <div className="space-y-5">
          {/* Controls Bar: Semester, Section, Day */}
          <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-700">Semester:</span>
                <select
                  value={selectedSem}
                  onChange={(e) => setSelectedSem(Number(e.target.value))}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 min-h-[38px]"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                    <option key={s} value={s}>
                      Semester {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-700">Section:</span>
                <select
                  value={selectedSec}
                  onChange={(e) => setSelectedSec(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 min-h-[38px]"
                >
                  {['A', 'B', 'C'].map((sec) => (
                    <option key={sec} value={sec}>
                      Section {sec}
                    </option>
                  ))}
                </select>
              </div>

              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-extrabold bg-brand-50 text-brand-700 border border-brand-200">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Class: Sem {selectedSem} - Sec {selectedSec}</span>
              </span>
            </div>

            <button
              onClick={handleOpenAddSlot}
              className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-brand-600/20 transition-all min-h-[38px]"
            >
              <Plus className="w-4 h-4" />
              <span>Add Period Slot</span>
            </button>
          </div>

          {/* Day Selector Pill Tabs */}
          <div className="flex border-b border-slate-200 touch-scroll text-xs font-bold text-slate-500 gap-1 pb-1">
            {daysOfWeek.map((day) => {
              const dayDoc = classList.find((c) => c.day === day);
              const count = dayDoc?.slots?.length || 0;
              return (
                <button
                  key={day}
                  onClick={() => setSchedulerDay(day)}
                  className={`px-4 sm:px-5 py-2.5 rounded-2xl border transition-all whitespace-nowrap min-h-[40px] flex items-center gap-2 ${
                    schedulerDay === day
                      ? 'bg-brand-600 text-white border-brand-600 shadow-md shadow-brand-600/20'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span>{day}</span>
                  {count > 0 && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                        schedulerDay === day ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Scheduled Slots Grid */}
          {loadingClass ? (
            <div className="flex justify-center py-16">
              <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : currentSlots.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 border border-slate-100 text-center">
              <Calendar className="w-12 h-12 mx-auto mb-2 text-slate-300 opacity-60" />
              <h4 className="font-bold text-slate-700 text-base">No Periods Scheduled on {schedulerDay}</h4>
              <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                No lecture or lab periods have been assigned for Semester {selectedSem} (Section {selectedSec}) on {schedulerDay}.
              </p>
              <button
                onClick={handleOpenAddSlot}
                className="mt-4 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>Schedule First Period</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {currentSlots.map((slot, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="px-2.5 py-0.5 bg-brand-50 text-brand-700 font-extrabold rounded-md text-[10px]">
                        Period {slot.periodNumber || idx + 1}
                      </span>
                      <div className="flex items-center gap-1 font-mono text-xs font-bold text-slate-600">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>{slot.startTime} - {slot.endTime}</span>
                      </div>
                    </div>

                    <h3 className="font-extrabold text-slate-900 text-base mt-2 mb-1">
                      {slot.subject?.name || 'Class Subject'}
                    </h3>
                    <span className="text-[11px] text-brand-600 font-mono font-bold">{slot.subject?.code}</span>

                    <div className="mt-3 space-y-1 text-xs text-slate-500 py-2 border-t border-slate-100">
                      <p className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{slot.classroom || 'Lecture Hall 301'}</span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
                        <span>Instructor: <strong className="text-slate-700">{slot.faculty?.name || 'Assigned Faculty'}</strong></span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      slot.type === 'Lab' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {slot.type || 'Lecture'}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleOpenEditSlot(slot, idx)}
                        className="p-1.5 text-slate-500 hover:text-brand-600 hover:bg-slate-100 rounded-lg transition-colors"
                        title="Edit Slot"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteSlot(idx)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        title="Delete Slot"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* MODE 2: FACULTY PERSONAL TEACHING SCHEDULE               */}
      {/* ======================================================== */}
      {activeTab === 'my-schedule' && (
        <div className="space-y-5">
          {/* Subheader & View Mode */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Personal Instructional Hours</h2>
              <p className="text-xs text-slate-500">All lectures, labs, and tutorials assigned to you across the department</p>
            </div>

            <div className="flex items-center gap-1.5 p-1 bg-slate-100 border border-slate-200 rounded-2xl self-start sm:self-auto">
              <button
                onClick={() => setViewMode('cards')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all min-h-[36px] ${
                  viewMode === 'cards'
                    ? 'bg-white text-brand-600 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <LayoutList className="w-3.5 h-3.5" />
                <span>Daily Cards</span>
              </button>
              <button
                onClick={() => setViewMode('matrix')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all min-h-[36px] ${
                  viewMode === 'matrix'
                    ? 'bg-white text-brand-600 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Grid3X3 className="w-3.5 h-3.5" />
                <span>Weekly Matrix</span>
              </button>
            </div>
          </div>

          {viewMode === 'cards' ? (
            <>
              {/* Day Selector Pill Tabs */}
              <div className="flex border-b border-slate-200 touch-scroll text-xs font-bold text-slate-500 gap-1 pb-1">
                {daysOfWeek.map((day) => (
                  <button
                    key={day}
                    onClick={() => setActiveDay(day)}
                    className={`px-4 sm:px-5 py-2.5 rounded-2xl border transition-all whitespace-nowrap min-h-[40px] ${
                      activeDay === day
                        ? 'bg-brand-600 text-white border-brand-600 shadow-md shadow-brand-600/20'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>

              {loadingSchedule ? (
                <div className="flex justify-center py-16">
                  <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : personalSlots.length === 0 ? (
                <div className="bg-white rounded-3xl p-12 border border-slate-100 text-center text-slate-400">
                  <Calendar className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <h4 className="font-bold text-slate-700 text-base">No Scheduled Periods on {activeDay}</h4>
                  <p className="text-xs text-slate-400 mt-1">Research, mentoring, and administrative period.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {personalSlots.map((slot, idx) => (
                    <div
                      key={idx}
                      className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="px-2.5 py-0.5 bg-brand-50 text-brand-700 font-extrabold rounded-md text-[10px]">
                            Period {slot.periodNumber || idx + 1}
                          </span>
                          <div className="flex items-center gap-1 font-mono text-xs font-bold text-slate-600">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            <span>{slot.startTime} - {slot.endTime}</span>
                          </div>
                        </div>

                        <h3 className="font-extrabold text-slate-900 text-base mt-2 mb-1">
                          {slot.subject?.name || 'Class Lecture'}
                        </h3>
                        <span className="text-[11px] text-brand-600 font-mono font-bold">{slot.subject?.code}</span>

                        <div className="mt-3 space-y-1 text-xs text-slate-500 py-2 border-t border-slate-100">
                          <p className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            <span>{slot.classroom || 'LH-301'}</span>
                          </p>
                          <p className="font-medium text-slate-700">
                            {slot.department} • Sem {slot.semester} ({slot.section})
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-brand-50 text-brand-700">
                          {slot.type || 'Lecture'}
                        </span>
                        <span className="text-[10px] text-slate-400">Assigned Session</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            /* Weekly Matrix Table */
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-slate-700">Faculty Weekly Instruction Matrix ({COLLEGE_HOURS})</span>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {COLLEGE_BREAKS.map((b) => `${b.label}: ${b.compactTime} (${b.duration})`).join(' • ')}
                  </p>
                </div>
                <span className="text-[10px] text-slate-400">Scroll horizontally on smaller screens &rarr;</span>
              </div>
              <div className="touch-scroll">
                <table className="w-full text-xs text-left border-collapse min-w-[900px]">
                  <thead className="bg-slate-50 text-slate-600 uppercase font-bold text-[10px] tracking-wider border-b border-slate-100">
                    <tr>
                      <th className="p-3.5 sticky left-0 bg-slate-50 z-10">Day</th>
                      {COLLEGE_PERIODS.map((p) => (
                        <th key={p.periodNumber} className="p-3.5">
                          <div>{p.shortLabel} ({p.compactTime})</div>
                          <span className="text-[9px] font-medium text-slate-400 normal-case">{p.session}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {daysOfWeek.map((day) => {
                      const daySchedules = timetables.filter((t) => t.day === day);
                      const daySlots = [];
                      daySchedules.forEach((tt) => {
                        tt.slots?.forEach((s) => daySlots.push(s));
                      });

                      return (
                        <tr key={day} className="hover:bg-slate-50/60 transition-colors">
                          <td className="p-3.5 font-bold text-slate-900 sticky left-0 bg-white shadow-xs">
                            {day}
                          </td>
                          {COLLEGE_PERIODS.map((p) => {
                            const pNum = p.periodNumber;
                            const slot = daySlots.find((s) => Number(s.periodNumber) === pNum);
                            return (
                              <td key={pNum} className="p-3.5 align-top min-w-[120px]">
                                {slot ? (
                                  <div className="p-2 rounded-xl bg-brand-50/40 border border-brand-100/60">
                                    <p className="font-bold text-slate-800 truncate">{slot.subject?.code || 'SUB'}</p>
                                    <p className="text-[10px] text-slate-500 truncate">{slot.classroom || 'LH-301'}</p>
                                    <span className="inline-block px-1.5 py-0.2 rounded text-[9px] font-bold mt-1 bg-brand-100 text-brand-700">
                                      {slot.type || 'Lecture'}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-slate-300 italic text-[11px]">—</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* ADD / EDIT PERIOD SLOT MODAL                             */}
      {/* ======================================================== */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingIndex(null);
          setErrorMsg('');
        }}
        title={editingIndex !== null ? `Edit Period Slot (${schedulerDay})` : `Add Period Slot (${schedulerDay})`}
      >
        <form onSubmit={handleSaveSlot} className="space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Period (9:30 AM - 4:45 PM)
              </label>
              <select
                value={slotData.periodNumber}
                onChange={(e) => handlePeriodNumberChange(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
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
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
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
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>
          <div className="text-[10px] text-slate-500 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2">
            Bell Schedule: {COLLEGE_BREAKS.map((b) => `${b.label} ${b.timeSlot} (${b.duration})`).join(' • ')}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Subject *
            </label>
            <select
              value={slotData.subject}
              onChange={(e) => setSlotData({ ...slotData, subject: e.target.value })}
              required
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800"
            >
              <option value="">-- Choose Subject --</option>
              {subjects.map((sub) => (
                <option key={sub._id} value={sub._id}>
                  {sub.name} ({sub.code}) - Sem {sub.semester}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Course Instructor / Faculty
            </label>
            <select
              value={slotData.faculty}
              onChange={(e) => setSlotData({ ...slotData, faculty: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800"
            >
              <option value="">-- Choose Faculty Member --</option>
              {facultyMembers.map((fac) => (
                <option key={fac._id} value={fac._id}>
                  {fac.name} ({fac.designation})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Classroom / Venue
              </label>
              <input
                type="text"
                value={slotData.classroom}
                onChange={(e) => setSlotData({ ...slotData, classroom: e.target.value })}
                placeholder="LH-301 or Lab 2"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Period Type
              </label>
              <select
                value={slotData.type}
                onChange={(e) => setSlotData({ ...slotData, type: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800"
              >
                <option value="Lecture">Lecture</option>
                <option value="Lab">Lab Practical</option>
                <option value="Tutorial">Tutorial</option>
                <option value="Seminar">Seminar</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setIsModalOpen(false);
                setEditingIndex(null);
                setErrorMsg('');
              }}
              className="px-4 py-2 text-slate-500 hover:text-slate-800 text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={formLoading}
              className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-600/20 disabled:opacity-50"
            >
              {formLoading ? 'Saving...' : editingIndex !== null ? 'Update Slot' : 'Save Slot'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default FacultyTimetable;
