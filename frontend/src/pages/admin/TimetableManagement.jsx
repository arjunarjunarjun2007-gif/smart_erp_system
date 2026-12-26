import React, { useState, useEffect } from 'react';
import { Calendar, Plus, Clock, MapPin, Edit2, Trash2 } from 'lucide-react';
import Modal from '../../components/Modal';
import { timetableAPI, departmentAPI, subjectAPI, facultyAPI } from '../../services/api';
import { COLLEGE_HOURS, COLLEGE_PERIODS, COLLEGE_BREAKS, getPeriodMeta } from '../../utils/collegeSchedule';

const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const TimetableManagement = () => {
  const [departments, setDepartments] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedSem, setSelectedSem] = useState(5);
  const [selectedSec, setSelectedSec] = useState('A');
  const [activeDay, setActiveDay] = useState('Monday');
  const [viewMode, setViewMode] = useState('daily');
  const [timetables, setTimetables] = useState([]);
  const [loading, setLoading] = useState(true);

  // Add/Edit Slot Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [slotData, setSlotData] = useState({
    periodNumber: 1,
    startTime: '09:30 AM',
    endTime: '10:20 AM',
    subject: '',
    faculty: '',
    classroom: 'Lecture Hall 301',
    type: 'Lecture'
  });

  const fetchFilters = async () => {
    try {
      const [dRes, sRes, fRes] = await Promise.all([
        departmentAPI.getAll(),
        subjectAPI.getAll(),
        facultyAPI.getAll()
      ]);
      if (dRes.data.success) {
        setDepartments(dRes.data.data);
        if (dRes.data.data.length > 0) setSelectedDept(dRes.data.data[0]._id);
      }
      if (sRes.data.success) setSubjects(sRes.data.data);
      if (fRes.data.success) setFaculty(fRes.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchTimetables = async () => {
    if (!selectedDept) return;
    setLoading(true);
    try {
      const res = await timetableAPI.getTimetable({
        department: selectedDept,
        year: selectedYear || undefined,
        semester: selectedSem,
        section: selectedSec
      });
      if (res.data.success) {
        setTimetables(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFilters();
  }, []);

  useEffect(() => {
    fetchTimetables();
  }, [selectedDept, selectedYear, selectedSem, selectedSec]);

  const currentDayDoc = timetables.find((t) => t.day === activeDay);
  const currentSlots = currentDayDoc?.slots || [];

  const handleOpenAddSlot = () => {
    const nextPeriod = Math.min(7, currentSlots.length + 1);
    const meta = getPeriodMeta(nextPeriod);
    setSlotData({
      periodNumber: nextPeriod,
      startTime: meta.startTime,
      endTime: meta.endTime,
      subject: subjects[0]?._id || '',
      faculty: faculty[0]?._id || '',
      classroom: 'Lecture Hall 301',
      type: 'Lecture'
    });
    setIsModalOpen(true);
  };

  const handlePeriodChange = (val) => {
    const pNum = Number(val) || 1;
    const meta = getPeriodMeta(pNum);
    setSlotData((prev) => ({
      ...prev,
      periodNumber: pNum,
      startTime: meta.startTime,
      endTime: meta.endTime,
    }));
  };

  const handleSaveSlot = async (e) => {
    e.preventDefault();
    try {
      const updatedSlots = [...currentSlots, slotData];
      await timetableAPI.save({
        department: selectedDept,
        course: departments.find(d => d._id === selectedDept)?.courses?.[0] || undefined,
        semester: selectedSem,
        section: selectedSec,
        day: activeDay,
        slots: updatedSlots
      });
      setIsModalOpen(false);
      fetchTimetables();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save timetable slot');
    }
  };

  const handleDeleteSlot = async (slotIdx) => {
    if (window.confirm('Delete this lecture slot?')) {
      try {
        const updatedSlots = currentSlots.filter((_, idx) => idx !== slotIdx);
        await timetableAPI.save({
          department: selectedDept,
          semester: selectedSem,
          section: selectedSec,
          day: activeDay,
          slots: updatedSlots
        });
        fetchTimetables();
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to delete slot');
      }
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Academic Timetable Matrix</h1>
          <p className="text-xs text-slate-500 mt-0.5">Design weekly instructional schedules, period allocations, and venue mappings</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setViewMode('daily')}
              className={`px-3 py-1.5 rounded-lg transition-all ${viewMode === 'daily' ? 'bg-white text-brand-700 shadow-2xs' : 'text-slate-500 hover:text-slate-800'}`}
            >
              Daily View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('weekly')}
              className={`px-3 py-1.5 rounded-lg transition-all ${viewMode === 'weekly' ? 'bg-white text-brand-700 shadow-2xs' : 'text-slate-500 hover:text-slate-800'}`}
            >
              Weekly Matrix
            </button>
          </div>

          <button
            onClick={handleOpenAddSlot}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-brand-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Period Slot</span>
          </button>
        </div>
      </div>

      {/* Class Selector Bar */}
      <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-xs flex flex-wrap items-center gap-3">
        <span className="text-xs font-bold text-slate-700">Class Config:</span>
        <select
          value={selectedDept}
          onChange={(e) => setSelectedDept(e.target.value)}
          className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
        >
          {departments.map((d) => (
            <option key={d._id} value={d._id}>{d.name} ({d.code})</option>
          ))}
        </select>

        <select
          value={selectedYear}
          onChange={(e) => {
            const yr = e.target.value;
            setSelectedYear(yr);
            if (yr) setSelectedSem(Number(yr) * 2 - 1);
          }}
          className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
        >
          <option value="">All Years</option>
          <option value="1">1st Year</option>
          <option value="2">2nd Year</option>
          <option value="3">3rd Year</option>
          <option value="4">4th Year</option>
        </select>

        <select
          value={selectedSem}
          onChange={(e) => setSelectedSem(Number(e.target.value))}
          className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
        >
          {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
            <option key={s} value={s}>Semester {s}</option>
          ))}
        </select>

        <select
          value={selectedSec}
          onChange={(e) => setSelectedSec(e.target.value)}
          className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
        >
          <option value="A">Section A</option>
          <option value="B">Section B</option>
          <option value="C">Section C</option>
        </select>
      </div>

      {/* Weekly Matrix OR Day Selector + Daily Grid */}
      {viewMode === 'weekly' ? (
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm overflow-x-auto">
          <h3 className="font-extrabold text-slate-900 text-base mb-4">
            Weekly Timetable Schedule (Semester {selectedSem} • Section {selectedSec})
          </h3>
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            <div className="space-y-4">
              {daysOfWeek.map((day) => {
                const dayDoc = timetables.find((t) => t.day === day);
                const slots = dayDoc?.slots || [];
                return (
                  <div key={day} className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                    <h4 className="font-extrabold text-xs uppercase tracking-wider text-brand-700 mb-2.5">{day}</h4>
                    {slots.length === 0 ? (
                      <p className="text-xs text-slate-400">No periods scheduled.</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        {slots.map((slot, sIdx) => (
                          <div key={sIdx} className="p-3 rounded-xl bg-white border border-slate-200 text-xs">
                            <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 mb-1">
                              <span>Period {slot.periodNumber || sIdx + 1}</span>
                              <span>{slot.startTime} - {slot.endTime}</span>
                            </div>
                            <p className="font-bold text-slate-900 truncate">{slot.subject?.name || 'Subject'}</p>
                            <p className="text-[11px] text-slate-500 truncate">{slot.faculty?.name || 'Faculty'} • {slot.classroom || 'Room'}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
      <>
      <div className="flex border-b border-slate-200 overflow-x-auto text-xs font-bold text-slate-500">
        {daysOfWeek.map((day) => (
          <button
            key={day}
            onClick={() => setActiveDay(day)}
            className={`px-5 py-3 border-b-2 transition-all whitespace-nowrap ${
              activeDay === day
                ? 'border-brand-600 text-brand-600 bg-brand-50/20'
                : 'border-transparent hover:text-slate-800'
            }`}
          >
            {day}
          </button>
        ))}
      </div>

      {/* Daily Slots Grid */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : currentSlots.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-100 text-center text-slate-400">
          <Calendar className="w-12 h-12 mx-auto mb-2 opacity-30" />
          <h4 className="font-bold text-slate-700 text-base">No Lectures Scheduled for {activeDay}</h4>
          <p className="text-xs text-slate-400 mt-1">Click "Add Period Slot" to allocate courses and faculty to this day.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {currentSlots.map((slot, idx) => (
            <div
              key={idx}
              className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2.5 py-0.5 bg-brand-50 text-brand-700 font-extrabold rounded-md text-[10px]">
                    Period {slot.periodNumber || idx + 1}
                  </span>
                  <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-slate-600">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>{slot.startTime} - {slot.endTime}</span>
                  </div>
                </div>

                <h3 className="font-extrabold text-slate-900 text-base mt-2 mb-1">
                  {slot.subject?.name || 'Subject'}
                </h3>
                <span className="text-[11px] text-brand-600 font-mono font-bold">{slot.subject?.code}</span>

                <div className="mt-3 space-y-1 text-xs text-slate-500 py-2 border-t border-slate-100">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{slot.classroom || 'LH-301'}</span>
                  </p>
                  <p>Faculty: <strong className="text-slate-700 font-semibold">{slot.faculty?.name || 'Unassigned'}</strong></p>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${slot.type === 'Lab' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-700'}`}>
                  {slot.type || 'Lecture'}
                </span>
                <button
                  onClick={() => handleDeleteSlot(idx)}
                  className="p-1 text-slate-400 hover:text-rose-600 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      </>
      )}

      {/* Add Slot Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={`Add Lecture Slot for ${activeDay}`}
      >
        <form onSubmit={handleSaveSlot} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Period ({COLLEGE_HOURS})</label>
              <select
                value={slotData.periodNumber}
                onChange={(e) => handlePeriodChange(e.target.value)}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              >
                {COLLEGE_PERIODS.map((p) => (
                  <option key={p.periodNumber} value={p.periodNumber}>
                    {p.label} • {p.session} ({p.compactTime})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Start Time</label>
              <input
                type="text"
                value={slotData.startTime}
                onChange={(e) => setSlotData({ ...slotData, startTime: e.target.value })}
                placeholder="09:30 AM"
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">End Time</label>
              <input
                type="text"
                value={slotData.endTime}
                onChange={(e) => setSlotData({ ...slotData, endTime: e.target.value })}
                placeholder="10:20 AM"
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>
          <div className="text-[10px] text-slate-500 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2">
            Bell Breaks: {COLLEGE_BREAKS.map((b) => `${b.label} ${b.timeSlot} (${b.duration})`).join(' • ')}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Subject</label>
            <select
              value={slotData.subject}
              onChange={(e) => setSlotData({ ...slotData, subject: e.target.value })}
              required
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            >
              {subjects.map((s) => (
                <option key={s._id} value={s._id}>{s.name} ({s.code})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Faculty</label>
            <select
              value={slotData.faculty}
              onChange={(e) => setSlotData({ ...slotData, faculty: e.target.value })}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            >
              {faculty.map((f) => (
                <option key={f._id} value={f._id}>{f.name} ({f.department?.name})</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Classroom / Lab</label>
              <input
                type="text"
                value={slotData.classroom}
                onChange={(e) => setSlotData({ ...slotData, classroom: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Period Type</label>
              <select
                value={slotData.type}
                onChange={(e) => setSlotData({ ...slotData, type: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="Lecture">Lecture</option>
                <option value="Lab">Lab</option>
                <option value="Tutorial">Tutorial</option>
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-slate-500 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md"
            >
              Save Period
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default TimetableManagement;
