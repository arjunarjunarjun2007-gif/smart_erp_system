import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Award, GraduationCap, Users, TrendingUp, Filter, Eye, BookOpen } from 'lucide-react';
import StatCard from '../../components/StatCard';
import {
  CgpaDepartmentBar,
  PerformanceDistributionChart,
  SemesterTrendLine,
  SubjectPerformanceBar,
} from '../../components/ChartWidgets';
import { markAPI, departmentAPI } from '../../services/api';

const CATEGORY_OPTIONS = [
  { value: '', label: 'All CGPA Categories' },
  { value: 'Distinction', label: 'Distinction (≥ 9.0 CGPA)' },
  { value: 'First Class', label: 'First Class (7.5 – 8.99 CGPA)' },
  { value: 'Second Class', label: 'Second Class (6.0 – 7.49 CGPA)' },
  { value: 'Needs Support', label: 'Needs Support (< 6.0 CGPA)' },
];

const AdminAcademics = () => {
  const [analytics, setAnalytics] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedDept, setSelectedDept] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [academicYear, setAcademicYear] = useState('');

  useEffect(() => {
    departmentAPI.getAll().then((res) => {
      if (res.data.success) setDepartments(res.data.data || []);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      try {
        const res = await markAPI.getAnalytics({
          department: selectedDept || undefined,
          year: selectedYear || undefined,
          semester: selectedSemester || undefined,
          section: selectedSection || undefined,
          category: selectedCategory || undefined,
          academicYear: academicYear || undefined,
        });
        if (res.data.success) {
          setAnalytics(res.data);
        }
      } catch (err) {
        console.error('Failed to fetch academic analytics:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, [selectedDept, selectedYear, selectedSemester, selectedSection, selectedCategory, academicYear]);

  const summary = analytics?.summary || {};
  const distinctionCount = analytics?.cgpaRanges?.find((r) => r.category === 'Distinction')?.count || 0;
  const supportCount = analytics?.cgpaRanges?.find((r) => r.category === 'Needs Support')?.count || 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Academic Performance & CGPA Intelligence
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Department-wise CGPA benchmarks, categorized scholar bands, and semester assessment trends
          </p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-xs flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
          <Filter className="w-4 h-4 text-slate-400" /> Filters:
        </div>
        <select
          value={selectedDept}
          onChange={(e) => setSelectedDept(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d._id} value={d._id}>{d.name} ({d.code})</option>
          ))}
        </select>
        <select
          value={selectedYear}
          onChange={(e) => { setSelectedYear(e.target.value); setSelectedSemester(''); }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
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
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
        >
          <option value="">All Semesters</option>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
            <option key={s} value={s}>Semester {s}</option>
          ))}
        </select>
        <select
          value={selectedSection}
          onChange={(e) => setSelectedSection(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
        >
          <option value="">All Sections</option>
          {['A', 'B', 'C'].map((sec) => (
            <option key={sec} value={sec}>Section {sec}</option>
          ))}
        </select>
        <select
          value={academicYear}
          onChange={(e) => setAcademicYear(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
        >
          <option value="">All Academic Years</option>
          <option value="2025-2026">2025-2026</option>
          <option value="2024-2025">2024-2025</option>
          <option value="2023-2024">2023-2024</option>
        </select>
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-brand-700"
        >
          {CATEGORY_OPTIONS.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* KPI Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <StatCard title="College Avg CGPA" value={`${summary.avgCgpa || 0} / 10`} subtitle={`${summary.totalStudents || 0} evaluated scholars`} icon={GraduationCap} color="brand" />
            <StatCard title="Distinction (≥ 9.0)" value={distinctionCount} subtitle="Top academic performers" icon={Award} color="emerald" />
            <StatCard title="Assessment Average" value={`${summary.avgMarkPct || 0}%`} subtitle={`${summary.totalMarksEntries || 0} evaluated marks`} icon={BookOpen} color="indigo" />
            <StatCard title="Needs Support (< 6.0)" value={supportCount} subtitle={`${summary.studentsWithArrears || 0} students w/ arrears`} icon={TrendingUp} color="rose" />
          </div>

          {/* Analytics Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
              <h3 className="font-extrabold text-slate-900 text-base mb-1">CGPA Category Distribution</h3>
              <p className="text-xs text-slate-400 mb-4">Students grouped across institutional CGPA tiers</p>
              <PerformanceDistributionChart ranges={analytics?.cgpaRanges || []} />
            </div>

            <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
              <h3 className="font-extrabold text-slate-900 text-base mb-1">Department-Wise Average CGPA</h3>
              <p className="text-xs text-slate-400 mb-4">Comparative CGPA benchmark across academic departments</p>
              <CgpaDepartmentBar departments={analytics?.deptPerformance || []} />
            </div>

            <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
              <h3 className="font-extrabold text-slate-900 text-base mb-1">Semester-Wise Marks Trend</h3>
              <p className="text-xs text-slate-400 mb-4">Progression of average assessment percentage across semesters</p>
              {analytics?.semesterTrends?.length ? (
                <SemesterTrendLine trends={analytics.semesterTrends} />
              ) : (
                <p className="text-xs text-slate-400 py-20 text-center">No semester assessment data for selected filter.</p>
              )}
            </div>

            <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
              <h3 className="font-extrabold text-slate-900 text-base mb-1">Subject-Wise Score Comparison</h3>
              <p className="text-xs text-slate-400 mb-4">Average percentage per course module</p>
              {analytics?.subjectAverages?.length ? (
                <SubjectPerformanceBar subjects={analytics.subjectAverages} />
              ) : (
                <p className="text-xs text-slate-400 py-20 text-center">No subject mark data available yet.</p>
              )}
            </div>
          </div>

          {/* Department Summary Cards */}
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
            <h3 className="font-extrabold text-slate-900 text-base mb-4">Department-Wise Academic Breakdown</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {(analytics?.deptPerformance || []).map((d) => (
                <div key={d.departmentId} className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-xs font-extrabold text-brand-700">{d.code}</span>
                    <span className="text-[11px] font-bold text-slate-500">{d.studentCount} students</span>
                  </div>
                  <p className="text-lg font-extrabold text-slate-900">{d.avgCgpa} <span className="text-xs font-semibold text-slate-400">CGPA</span></p>
                  <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">{d.distinctionCount} Distinction • {d.arrearStudents} Arrears</p>
                </div>
              ))}
            </div>
          </div>

          {/* Categorized Student List */}
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                  <Users className="w-5 h-5 text-brand-600" />
                  Categorized Student Academic Standing ({analytics?.categorizedStudents?.length || 0})
                </h3>
                <p className="text-xs text-slate-400">Click any category filter above to inspect students in that CGPA band</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORY_OPTIONS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setSelectedCategory(c.value)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors ${
                      selectedCategory === c.value ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {c.value || 'All'}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400">
                    <th className="py-2.5 px-3">Student</th>
                    <th className="py-2.5 px-3">Department & Class</th>
                    <th className="py-2.5 px-3">CGPA</th>
                    <th className="py-2.5 px-3">Performance Band</th>
                    <th className="py-2.5 px-3">Arrears</th>
                    <th className="py-2.5 px-3">Attendance %</th>
                    <th className="py-2.5 px-3 text-right">Profile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(analytics?.categorizedStudents || []).map((st) => (
                    <tr key={st._id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3">
                        <span className="font-bold text-slate-900">{st.name}</span>
                        <span className="block text-[10px] font-mono text-slate-400">{st.studentId}</span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{st.departmentCode} • Sem {st.semester} ({st.section})</td>
                      <td className="py-2.5 px-3 font-extrabold text-slate-900">{Number(st.cgpa).toFixed(2)}</td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          st.cgpaCategory === 'Distinction' ? 'bg-indigo-100 text-indigo-700' :
                          st.cgpaCategory === 'First Class' ? 'bg-emerald-100 text-emerald-700' :
                          st.cgpaCategory === 'Second Class' ? 'bg-amber-100 text-amber-700' :
                          'bg-rose-100 text-rose-700'
                        }`}>
                          {st.cgpaCategory}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-700">{st.arrears}</td>
                      <td className="py-2.5 px-3 font-bold text-slate-800">{st.overallAttendance}%</td>
                      <td className="py-2.5 px-3 text-right">
                        <Link
                          to={`/admin/students/${st._id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700 font-bold hover:bg-brand-100"
                        >
                          <Eye className="w-3.5 h-3.5" /> View
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {(!analytics?.categorizedStudents || analytics.categorizedStudents.length === 0) && (
                    <tr>
                      <td colSpan="7" className="py-8 text-center text-slate-400">No students match the selected criteria.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminAcademics;
