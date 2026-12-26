import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Users, CalendarCheck, BookMarked, ArrowRight } from 'lucide-react';
import { dashboardAPI } from '../../services/api';

const FacultySubjects = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFacultyData = async () => {
      try {
        const res = await dashboardAPI.getFacultyStats();
        if (res.data.success) {
          setData(res.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchFacultyData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const faculty = data?.faculty || {};
  const subjects = faculty.assignedSubjects || [];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Assigned Teaching Curriculum</h1>
        <p className="text-xs text-slate-500 mt-0.5">Courses and laboratories under your instructional supervision</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {subjects.map((sub) => (
          <div
            key={sub._id}
            className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="px-3 py-1 bg-brand-50 text-brand-700 font-mono font-bold rounded-xl text-xs">
                  {sub.code}
                </span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${sub.type === 'Practical' ? 'bg-indigo-100 text-indigo-700' : 'bg-emerald-100 text-emerald-700'}`}>
                  {sub.type || 'Theory'}
                </span>
              </div>

              <h3 className="font-extrabold text-slate-900 text-base mb-1">{sub.name}</h3>
              <p className="text-xs text-slate-500 mb-4">
                Semester {sub.semester} • {sub.credits} Academic Credits
              </p>

              <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 rounded-2xl border border-slate-100 text-center text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block">Class Type</span>
                  <strong className="text-slate-800">{sub.type}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Credits</span>
                  <strong className="text-slate-800">{sub.credits}</strong>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <Link
                to={`/faculty/attendance?subject=${sub.code}&sem=${sub.semester}`}
                className="px-3 py-1.5 bg-brand-50 text-brand-700 hover:bg-brand-100 rounded-xl text-xs font-bold flex items-center gap-1"
              >
                <CalendarCheck className="w-3.5 h-3.5" />
                <span>Attendance</span>
              </Link>
              <Link
                to={`/faculty/marks?subject=${sub.code}&sem=${sub.semester}`}
                className="px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-xl text-xs font-bold flex items-center gap-1"
              >
                <BookMarked className="w-3.5 h-3.5" />
                <span>Marks</span>
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default FacultySubjects;
