import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Users, Mail, Phone, Sparkles, Bus, Home, Pencil } from 'lucide-react';
import PerformancePredictionCard from '../../components/PerformancePredictionCard';
import PlacementReadinessWidget from '../../components/PlacementReadinessWidget';
import ProfileEditor from '../../components/ProfileEditor';
import { studentAPI } from '../../services/api';

const StudentProfile = () => {
  const { user, refreshUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const student = user?.studentProfile || {};

  const handleSave = async (updates) => {
    await studentAPI.update(student._id, updates);
    await refreshUser();
    setEditing(false);
  };

  const is75 = student.admissionQuota === '7.5' || student.isFeeExempted;
  const isMQ = student.admissionQuota === 'MQ';
  const isDay = student.residenceType === 'Day Scholar';

  const quotaLabel = is75
    ? '7.5% Government School Reservation Scheme (7.5)'
    : isMQ
    ? 'Management Quota (MQ)'
    : 'Government Quota (GQ)';

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-bold text-brand-600 uppercase tracking-wider">Student Portal / My Profile</div>
        </div>
      </div>
      {editing && (
        <ProfileEditor role="student" profile={student} onSave={handleSave} onCancel={() => setEditing(false)} />
      )}
      {/* Profile Header Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm flex flex-col sm:flex-row items-start sm:items-center gap-6">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-brand-600 to-indigo-600 text-white font-black text-3xl flex items-center justify-center shadow-xl shadow-brand-600/30">
          {user?.name?.[0] || 'S'}
        </div>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-extrabold text-slate-900">{user?.name}</h1>
            <button onClick={() => setEditing(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-50 text-brand-700 text-xs font-bold hover:bg-brand-100" aria-label="Edit student profile">
              <Pencil className="w-3.5 h-3.5" /> Edit profile
            </button>
            <span className="px-2.5 py-0.5 bg-brand-50 text-brand-700 font-mono font-bold rounded-lg text-xs">
              {student.studentId || 'STU2023101'}
            </span>

            {/* Accommodation Badge */}
            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
              isDay ? 'bg-amber-100 text-amber-800 border border-amber-200' : 'bg-cyan-100 text-cyan-800 border border-cyan-200'
            }`}>
              {isDay ? <Bus className="w-3.5 h-3.5 text-amber-600" /> : <Home className="w-3.5 h-3.5 text-cyan-600" />}
              <span>{student.residenceType || 'Day Scholar'}</span>
            </span>

            {/* First Graduate Badge */}
            {student.isFirstGraduate && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-purple-100 text-purple-800 border border-purple-200 font-extrabold text-xs rounded-full">
                <span>First Graduate (-₹25,000 Tuition)</span>
              </span>
            )}

            {/* Quota Badge */}
            {is75 ? (
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-800 border border-emerald-300 font-extrabold text-xs rounded-full shadow-2xs">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                <span>7.5% Govt Free Scheme</span>
              </span>
            ) : isMQ ? (
              <span className="px-2.5 py-1 bg-purple-100 text-purple-700 border border-purple-200 font-bold text-xs rounded-full">
                Management Quota (MQ)
              </span>
            ) : (
              <span className="px-2.5 py-1 bg-blue-100 text-blue-700 border border-blue-200 font-bold text-xs rounded-full">
                Government Quota (GQ)
              </span>
            )}
          </div>

          <p className="text-xs text-slate-500 mt-1">
            Department of {student.department?.name || 'Computer Science & Engineering'} • Year {student.year || 3} (Sem {student.semester || 5} - Section {student.section || 'A'})
          </p>

          <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-slate-500">
            <span className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-slate-400" /> {user?.email}</span>
            <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-slate-400" /> {student.phone || '+91 98765 43210'}</span>
          </div>
        </div>
      </div>

      {/* 7.5% Government Reservation Scholarship Banner */}
      {is75 && (
        <div className="p-6 bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white rounded-3xl shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 rounded-full text-xs font-extrabold">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              100% Free Government Education Scheme
            </div>
            <h3 className="font-extrabold text-base text-white">7.5% Preferential Government School Reservation</h3>
            <p className="text-xs text-emerald-100/80 max-w-xl">
              Under the 7.5% Government scheme for {student.residenceType || 'students'}, academic and campus fees (<strong>Tuition, {isDay ? 'Bus Transport' : 'Hostel & Dining'}, and Semester Examination</strong>) are 100% sponsored (₹0). <strong>Placement Training Fee remains payable separately.</strong>
            </p>
          </div>
          <div className="px-4 py-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 text-center shrink-0 self-stretch md:self-auto">
            <span className="text-[10px] text-emerald-200 uppercase font-bold tracking-wider block">Fee Exemption Status</span>
            <span className="text-base font-extrabold text-emerald-300">Academic Fees Waived • Placement Due</span>
          </div>
        </div>
      )}

      {/* Information Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Personal & Demographic Info */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-3 text-xs">
          <h3 className="font-extrabold text-slate-800 text-sm mb-3 uppercase tracking-wider">Demographic & Campus Accommodation</h3>
          <div className="space-y-2.5 text-slate-600">
            <p className="flex justify-between border-b border-slate-100 pb-1.5">
              <strong className="text-slate-800">Accommodation Type:</strong>
              <span className="font-bold text-slate-900">{student.residenceType || 'Day Scholar'}</span>
            </p>
            <p className="flex justify-between border-b border-slate-100 pb-1.5">
              <strong className="text-slate-800">{isDay ? 'Bus Route / Boarding:' : 'Hostel Block & Room:'}</strong>
              <span className="font-bold text-brand-700">
                {isDay ? (student.busRouteNumber || 'Route 12 - North Express') : (student.hostelRoomNumber || 'Block B - Room 304')}
              </span>
            </p>
            <p className="flex justify-between border-b border-slate-100 pb-1.5">
              <strong className="text-slate-800">Admission Quota:</strong>
              <span className="font-bold text-slate-900">{quotaLabel}</span>
            </p>
            <p className="flex justify-between border-b border-slate-100 pb-1.5">
              <strong className="text-slate-800">Fee Exemption:</strong>
              <span className={`font-bold ${is75 ? 'text-emerald-600' : 'text-slate-700'}`}>
                {is75 ? '100% Free / Govt Scheme (₹0)' : 'Standard Rate'}
              </span>
            </p>
            <p className="flex justify-between border-b border-slate-100 pb-1.5">
              <strong className="text-slate-800">Date of Birth:</strong>
              <span>{student.dob ? new Date(student.dob).toLocaleDateString() : '15 May 2003'}</span>
            </p>
            <p className="flex justify-between border-b border-slate-100 pb-1.5">
              <strong className="text-slate-800">Gender:</strong>
              <span>{student.gender || 'Male'}</span>
            </p>
            <p className="flex justify-between border-b border-slate-100 pb-1.5">
              <strong className="text-slate-800">Blood Group:</strong>
              <span>{student.bloodGroup || 'O+'}</span>
            </p>
            <p className="flex justify-between border-b border-slate-100 pb-1.5">
              <strong className="text-slate-800">Admission Year:</strong>
              <span>{student.admissionYear || 2023}</span>
            </p>
            <p className="pt-1">
              <strong className="text-slate-800 block mb-0.5">Permanent Address:</strong>
              <span className="text-slate-600">
                {student.address?.street || '12 Tech Residency'}, {student.address?.city || 'Bengaluru'}, {student.address?.state || 'Karnataka'}
              </span>
            </p>
          </div>
        </div>

        {/* Parent / Guardian Information */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-3 text-xs">
          <h3 className="font-extrabold text-slate-800 text-sm mb-3 uppercase tracking-wider">Parent & Guardian Information</h3>
          <div className="space-y-2.5 text-slate-600">
            <p className="flex justify-between border-b border-slate-100 pb-1.5">
              <strong className="text-slate-800">Father's Name:</strong>
              <span>{student.parentDetails?.fatherName || 'Mr. Sharma Sr.'}</span>
            </p>
            <p className="flex justify-between border-b border-slate-100 pb-1.5">
              <strong className="text-slate-800">Mother's Name:</strong>
              <span>{student.parentDetails?.motherName || 'Mrs. Sunita Sharma'}</span>
            </p>
            <p className="flex justify-between border-b border-slate-100 pb-1.5">
              <strong className="text-slate-800">Parent Contact:</strong>
              <span>{student.parentDetails?.phone || '+91 98765 11111'}</span>
            </p>
            <p className="flex justify-between border-b border-slate-100 pb-1.5">
              <strong className="text-slate-800">Parent Email:</strong>
              <span>{student.parentDetails?.email || 'parent.aditya@gmail.com'}</span>
            </p>
            <p className="flex justify-between border-b border-slate-100 pb-1.5">
              <strong className="text-slate-800">Occupation:</strong>
              <span>{student.parentDetails?.occupation || 'Software Architect'}</span>
            </p>
          </div>
        </div>
      </div>

      {/* AI Performance & Employability Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PerformancePredictionCard studentId={student._id} />
        <PlacementReadinessWidget studentId={student._id} />
      </div>
    </div>
  );
};

export default StudentProfile;
