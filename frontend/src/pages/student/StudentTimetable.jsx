import React, { useState, useEffect } from 'react';
import { Calendar, Clock, MapPin, Sparkles, Grid3X3, LayoutList } from 'lucide-react';
import { timetableAPI } from '../../services/api';
import { COLLEGE_HOURS, COLLEGE_PERIODS, COLLEGE_BREAKS } from '../../utils/collegeSchedule';

const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const StudentTimetable = () => {
  const [weeklyData, setWeeklyData] = useState([]);
  const [activeDay, setActiveDay] = useState('Monday');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'matrix'
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTimetable = async () => {
      try {
        const res = await timetableAPI.getStudentWeekly();
        if (res.data.success) {
          setWeeklyData(res.data.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchTimetable();
  }, []);

  const currentDayDoc = weeklyData.find((d) => d.day === activeDay);
  const slots = currentDayDoc?.slots || [];

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Weekly Class Timetable</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            College Timings: <strong className="text-slate-700">{COLLEGE_HOURS}</strong> • Morning 4 Periods & Evening 3 Periods
          </p>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 border border-slate-200 rounded-2xl self-start sm:self-auto">
          <button
            onClick={() => setViewMode('cards')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all min-h-[36px] touch-manipulation ${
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
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all min-h-[36px] touch-manipulation ${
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
                className={`px-4 sm:px-5 py-2.5 rounded-2xl border transition-all whitespace-nowrap min-h-[40px] touch-manipulation ${
                  activeDay === day
                    ? 'bg-brand-600 text-white border-brand-600 shadow-md shadow-brand-600/20'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {day}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : slots.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 border border-slate-100 text-center text-slate-400">
              <Calendar className="w-12 h-12 mx-auto mb-2 opacity-30" />
              <h4 className="font-bold text-slate-700 text-base">No Lectures on {activeDay}</h4>
              <p className="text-xs text-slate-400 mt-1">Free study and extracurricular activity day.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {slots.map((slot, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xs hover:shadow-md transition-all flex flex-col justify-between touch-card"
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
                      {slot.subject?.name || 'Subject'}
                    </h3>
                    <span className="text-[11px] text-brand-600 font-mono font-bold">{slot.subject?.code}</span>

                    <div className="mt-3 space-y-1 text-xs text-slate-500 py-2 border-t border-slate-100">
                      <p className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{slot.classroom || 'LH-301'}</span>
                      </p>
                      <p>Faculty: <strong className="text-slate-700 font-semibold">{slot.faculty?.name || 'Course Instructor'}</strong></p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${slot.type === 'Lab' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-700'}`}>
                      {slot.type || 'Lecture'}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">Verified Schedule</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        /* Scrollable Weekly Matrix Table for Tablets, iPads & Laptops */
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold text-slate-700">Full Weekly Schedule Matrix ({COLLEGE_HOURS})</span>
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
                  const dDoc = weeklyData.find((d) => d.day === day);
                  const dSlots = dDoc?.slots || [];
                  return (
                    <tr key={day} className="hover:bg-slate-50/60 transition-colors">
                      <td className="p-3.5 font-bold text-slate-900 sticky left-0 bg-white shadow-xs">
                        {day}
                      </td>
                      {COLLEGE_PERIODS.map((p) => {
                        const pNum = p.periodNumber;
                        const slot = dSlots.find((s) => Number(s.periodNumber) === pNum) || dSlots[pNum - 1];
                        return (
                          <td key={pNum} className="p-3.5 align-top min-w-[120px]">
                            {slot ? (
                              <div className="p-2 rounded-xl bg-brand-50/40 border border-brand-100/60">
                                <p className="font-bold text-slate-800 truncate">{slot.subject?.code || 'SUB'}</p>
                                <p className="text-[10px] text-slate-500 truncate">{slot.classroom || 'LH-301'}</p>
                                <span className={`inline-block px-1.5 py-0.2 rounded text-[9px] font-bold mt-1 ${slot.type === 'Lab' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200 text-slate-700'}`}>
                                  {slot.type || 'Lec'}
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
  );
};

export default StudentTimetable;
