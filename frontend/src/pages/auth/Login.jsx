import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Shield,
  Sparkles,
  ArrowRight,
  Users,
  GraduationCap,
  Briefcase,
  Building2,
  ExternalLink,
  CreditCard
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const portals = [
  {
    role: 'admin',
    title: 'Administrator Portal',
    path: '/login/admin',
    email: 'admin@college.edu',
    password: 'Admin@123',
    icon: Shield,
    color: 'from-purple-600 to-indigo-600',
    tag: 'Full Governance',
    desc: 'Manage institutional students, faculty, fee structures, timetable matrices & AI analytics'
  },
  {
    role: 'hod',
    title: 'Head of Department (HOD) Portal',
    path: '/login/hod',
    email: 'HOD001',
    password: '0001@1980',
    icon: Building2,
    color: 'from-indigo-600 to-blue-600',
    tag: 'Departmental Leadership',
    desc: 'Access your department faculty, supervise department students, track attendance % & AI academic risks'
  },
  {
    role: 'class_incharge',
    title: 'Class Incharge & Advisor Portal',
    path: '/login/class_incharge',
    email: 'FAC002',
    password: '0002@1988',
    icon: GraduationCap,
    color: 'from-teal-600 to-cyan-600',
    tag: 'Class Advisor Console',
    desc: 'Identify all class student details, enroll new scholars, and update student profiles anytime'
  },
  {
    role: 'faculty',
    title: 'Faculty & Professor Portal',
    path: '/login/faculty',
    email: 'FAC001',
    password: '0001@1985',
    icon: GraduationCap,
    color: 'from-blue-600 to-cyan-600',
    tag: 'Classroom & Grading',
    desc: 'Mark lecture attendance, enter test marks, view subject performance and timetables'
  },
  {
    role: 'student',
    title: 'Student Portal',
    path: '/login/student',
    email: 'STU2023101',
    password: '3101@2003',
    icon: Users,
    color: 'from-emerald-600 to-teal-600',
    tag: 'Student Academic Hub',
    desc: 'Login via Roll No. Dynamic Password: [Roll No Last 4 Digits]@[Birth Year]'
  },
  {
    role: 'placement_officer',
    title: 'Placement Officer Portal',
    path: '/login/placement',
    email: 'placement@college.edu',
    password: 'Placement@123',
    icon: Briefcase,
    color: 'from-amber-600 to-orange-600',
    tag: 'Corporate Drives',
    desc: 'Manage recruitment drives, shortlist eligible candidates, and track college placement statistics'
  },
  {
    role: 'fee_manager',
    title: 'Fees Management Portal',
    path: '/login/fees',
    email: 'FEE001',
    password: 'Fees@123',
    icon: CreditCard,
    color: 'from-cyan-600 to-blue-600',
    tag: 'Fees & Receipts',
    desc: 'Dedicated Login ID for fee billing, payment settlements, PDF receipts & fee reports'
  }
];

const Login = () => {
  const navigate = useNavigate();
  const { demoLogin } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleDemoClick = async (role) => {
    setError('');
    setLoading(true);
    const res = await demoLogin(role);
    setLoading(false);
    if (res.success) {
      redirectByRole(res.user.role);
    } else {
      setError(res.message);
    }
  };

  const redirectByRole = (role) => {
    if (role === 'admin') navigate('/admin/dashboard');
    else if (role === 'hod') navigate('/hod/dashboard');
    else if (role === 'class_incharge') navigate('/incharge/dashboard');
    else if (role === 'faculty') navigate('/faculty/dashboard');
    else if (role === 'placement_officer') navigate('/placement/dashboard');
    else if (role === 'fee_manager') navigate('/fees/dashboard');
    else navigate('/student/dashboard');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-950 via-slate-900 to-navy-900 text-slate-100 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Ambient background glows */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-brand-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-4xl text-center mb-8 relative z-10">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-3xl bg-gradient-to-tr from-brand-500 to-indigo-500 shadow-xl shadow-brand-500/30 mb-3 border border-white/20">
          <GraduationCap className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">Smart College ERP System</h1>
        <p className="mt-1.5 text-xs sm:text-sm text-slate-400 flex items-center justify-center gap-1.5 font-medium">
          <Sparkles className="w-4 h-4 text-brand-400" />
          Select your dedicated institutional portal to sign in
        </p>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-5xl relative z-10 space-y-8">
        {/* 5 Dedicated Separate Portal Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {portals.map((p) => {
            const Icon = p.icon;
            return (
              <div
                key={p.role}
                className="bg-white/10 backdrop-blur-xl border border-white/15 rounded-3xl p-5 shadow-xl flex flex-col justify-between hover:border-white/30 transition-all group"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className={`p-3 rounded-2xl bg-gradient-to-br ${p.color} text-white shadow-md group-hover:scale-105 transition-transform`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-slate-300">
                      {p.tag}
                    </span>
                  </div>

                  <h3 className="font-extrabold text-base text-white group-hover:text-brand-300 transition-colors">
                    {p.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    {p.desc}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-white/10 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                    <span>{p.email}</span>
                    <span className="text-slate-500">{p.password}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to={p.path}
                      className="py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-bold flex items-center justify-center gap-1 transition-all"
                    >
                      <span>Portal Page</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                    <button
                      onClick={() => handleDemoClick(p.role)}
                      disabled={loading}
                      className={`py-2 px-3 rounded-xl bg-gradient-to-r ${p.color} text-white text-xs font-bold flex items-center justify-center gap-1 shadow-md transition-all disabled:opacity-50`}
                    >
                      <span>1-Click Login</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {error && (
            <div className="mb-3 p-2 bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs rounded-xl">
              {error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
