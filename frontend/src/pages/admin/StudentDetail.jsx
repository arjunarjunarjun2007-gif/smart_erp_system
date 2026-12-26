import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Users,
  GraduationCap,
  CalendarCheck,
  BookMarked,
  CreditCard,
  Briefcase,
  Sparkles,
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  Calendar,
  AlertTriangle,
  FileText
} from 'lucide-react';
import PerformancePredictionCard from '../../components/PerformancePredictionCard';
import PlacementReadinessWidget from '../../components/PlacementReadinessWidget';
import { studentAPI } from '../../services/api';

const StudentDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    const fetchStudent = async () => {
      try {
        const res = await studentAPI.getById(id);
        if (res.data.success) {
          setData(res.data);
        }
      } catch (err) {
        console.error('Failed to load student details:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStudent();
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const student = data?.student || {};
  const attendance = data?.attendanceRecords || [];
  const marks = data?.marks || [];
  const fees = data?.fees || [];
  const applications = data?.applications || [];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Back button */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Student Roster</span>
      </button>

      {/* Student Profile Header Banner */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-brand-600 to-indigo-600 text-white font-black text-2xl flex items-center justify-center shadow-lg shadow-brand-600/30">
            {student.name?.[0] || 'S'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">{student.name}</h1>
              <span className="px-2 py-0.5 bg-brand-50 text-brand-700 font-bold rounded-md text-xs">
                {student.studentId}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {student.department?.name} • Year {student.year} (Sem {student.semester} - Section {student.section})
            </p>
            <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-slate-500">
              <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5 text-slate-400" /> {student.email}</span>
              <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-slate-400" /> {student.phone}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto justify-end border-t md:border-t-0 pt-4 md:pt-0 border-slate-100">
          <div className="text-center px-4 py-2 bg-slate-50 rounded-2xl border border-slate-100">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Attendance</span>
            <span className={`text-base font-extrabold ${student.academicProfile?.overallAttendance < 75 ? 'text-rose-600' : 'text-emerald-600'}`}>
              {student.academicProfile?.overallAttendance || 85}%
            </span>
          </div>
          <div className="text-center px-4 py-2 bg-slate-50 rounded-2xl border border-slate-100">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">CGPA</span>
            <span className="text-base font-extrabold text-indigo-600">
              {student.academicProfile?.cgpa || 8.0}
            </span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 overflow-x-auto text-xs font-bold text-slate-500">
        {[
          { id: 'overview', label: 'Overview & AI Insights', icon: Sparkles },
          { id: 'personal', label: 'Personal & Parent Details', icon: Users },
          { id: 'attendance', label: `Attendance Records (${attendance.length})`, icon: CalendarCheck },
          { id: 'marks', label: `Marks & Grades (${marks.length})`, icon: BookMarked },
          { id: 'fees', label: `Fees & Payments (${fees.length})`, icon: CreditCard },
          { id: 'placements', label: `Placements (${applications.length})`, icon: Briefcase },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-3 border-b-2 transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-brand-600 text-brand-600'
                  : 'border-transparent hover:text-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <PerformancePredictionCard studentId={student._id} />
            <PlacementReadinessWidget studentId={student._id} />
          </div>
        </div>
      )}

      {activeTab === 'personal' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm text-xs">
          <div>
            <h3 className="text-sm font-extrabold text-slate-800 mb-3 uppercase tracking-wider">Demographic Information</h3>
            <div className="space-y-2 text-slate-600">
              <p><strong className="text-slate-800">Date of Birth:</strong> {student.dob ? new Date(student.dob).toLocaleDateString() : '—'}</p>
              <p><strong className="text-slate-800">Gender:</strong> {student.gender}</p>
              <p><strong className="text-slate-800">Blood Group:</strong> {student.bloodGroup || 'O+'}</p>
              <p><strong className="text-slate-800">Admission Year:</strong> {student.admissionYear}</p>
              <p><strong className="text-slate-800">Residential Address:</strong> {student.address?.street}, {student.address?.city}, {student.address?.state} - {student.address?.pincode}</p>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-extrabold text-slate-800 mb-3 uppercase tracking-wider">Parent & Guardian Records</h3>
            <div className="space-y-2 text-slate-600">
              <p><strong className="text-slate-800">Father Name:</strong> {student.parentDetails?.fatherName || '—'}</p>
              <p><strong className="text-slate-800">Mother Name:</strong> {student.parentDetails?.motherName || '—'}</p>
              <p><strong className="text-slate-800">Parent Phone:</strong> {student.parentDetails?.phone || '—'}</p>
              <p><strong className="text-slate-800">Parent Email:</strong> {student.parentDetails?.email || '—'}</p>
              <p><strong className="text-slate-800">Occupation:</strong> {student.parentDetails?.occupation || '—'}</p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'attendance' && (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/60 font-bold text-xs text-slate-700">
            Attendance Session History
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {attendance.map((log) => {
              const rec = log.records?.find(r => r.student?.toString() === student._id.toString());
              return (
                <div key={log._id} className="p-4 flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-slate-800">{log.subject?.name} ({log.subject?.code})</h4>
                    <p className="text-slate-400">{new Date(log.date).toLocaleDateString()} • {log.timeSlot}</p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full font-bold text-xs ${rec?.status === 'Present' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                    {rec?.status || 'Absent'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'marks' && (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/60 font-bold text-xs text-slate-700">
            Internal Assessments & Examination Results
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {marks.map((m) => (
              <div key={m._id} className="p-4 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-800">{m.subject?.name}</h4>
                  <p className="text-slate-400">{m.examType} • Semester {m.semester}</p>
                </div>
                <div className="text-right">
                  <span className="font-extrabold text-slate-900">{m.marksObtained} / {m.maxMarks}</span>
                  <span className="block text-[11px] font-bold text-brand-600">Grade {m.grade} ({m.percentage}%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'fees' && (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/60 font-bold text-xs text-slate-700">
            Fee Invoices & Dues
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {fees.map((f) => (
              <div key={f._id} className="p-4 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-800">{f.title} ({f.feeCategory})</h4>
                  <p className="text-slate-400">Due Date: {new Date(f.dueDate).toLocaleDateString()}</p>
                </div>
                <div className="text-right">
                  <span className="font-extrabold text-slate-900">₹{f.totalAmount.toLocaleString()}</span>
                  <span className={`block text-[11px] font-bold ${f.status === 'Paid' ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {f.status} {f.pendingAmount > 0 && `(Pending: ₹${f.pendingAmount.toLocaleString()})`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'placements' && (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/60 font-bold text-xs text-slate-700">
            Placement Applications & Drive Status
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {applications.map((app) => (
              <div key={app._id} className="p-4 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-800">{app.drive?.company?.name || 'Company'}</h4>
                  <p className="text-slate-400">Role: {app.drive?.jobRole || 'Engineer'}</p>
                </div>
                <span className={`px-2.5 py-1 rounded-full font-bold text-xs ${app.status === 'Selected' ? 'bg-emerald-100 text-emerald-700' : 'bg-brand-50 text-brand-700'}`}>
                  {app.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentDetail;
