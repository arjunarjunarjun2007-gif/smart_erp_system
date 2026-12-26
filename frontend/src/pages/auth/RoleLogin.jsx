import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Shield,
  Sparkles,
  ArrowRight,
  Lock,
  Mail,
  Users,
  GraduationCap,
  Briefcase,
  Building2,
  CheckCircle2,
  KeyRound,
  ArrowLeft,
  IdCard,
  CreditCard
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const roleConfigs = {
  admin: {
    roleKey: 'admin',
    title: 'Administrator Portal',
    subtitle: 'Institutional Governance & Academic Management System',
    badge: 'Institutional Governance',
    email: 'admin@college.edu',
    password: 'Admin@123',
    passwordHint: 'Admin@123 or Master Administrator Password',
    identifierLabel: 'Administrator Email or Username',
    identifierPlaceholder: 'admin@college.edu or admin',
    demoChips: [
      { label: 'admin@college.edu', value: 'admin@college.edu', defaultPassword: 'Admin@123' },
      { label: 'admin (Username)', value: 'admin', defaultPassword: 'Admin@123' }
    ],
    icon: Shield,
    themeGradient: 'from-purple-600 to-indigo-600',
    glowColor: 'bg-purple-600/25',
    accentColor: 'text-purple-400',
    ringColor: 'focus:ring-purple-500/50 focus:border-purple-500',
    buttonGradient: 'from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 shadow-purple-600/30',
    redirectPath: '/admin/dashboard',
    desc: 'Manage all students, faculty members, institutional fees, timetable matrices & AI predictive analytics.'
  },
  hod: {
    roleKey: 'hod',
    title: 'Head of Department (HOD) Portal',
    subtitle: 'Departmental Academic Leadership & Faculty/Student Console',
    badge: 'Departmental Command',
    email: 'HOD001',
    password: '0001@1980',
    passwordHint: 'Faculty ID last digits @ Birth year (e.g. 0001@1980 or HOD@123)',
    identifierLabel: 'Faculty ID / Employee Code or Official Email',
    identifierPlaceholder: 'HOD001, FAC001, or hod@college.edu',
    demoChips: [
      { label: 'HOD001 (HOD ID)', value: 'HOD001', defaultPassword: '0001@1980' },
      { label: 'FAC001 (Faculty ID)', value: 'FAC001', defaultPassword: '0001@1985' },
      { label: 'hod@college.edu', value: 'hod@college.edu', defaultPassword: 'HOD@123' }
    ],
    icon: Building2,
    themeGradient: 'from-indigo-600 to-blue-600',
    glowColor: 'bg-indigo-600/25',
    accentColor: 'text-indigo-400',
    ringColor: 'focus:ring-indigo-500/50 focus:border-indigo-500',
    buttonGradient: 'from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 shadow-indigo-600/30',
    redirectPath: '/hod/dashboard',
    desc: 'Access your department faculty, supervise department students, track attendance % & AI academic risks.'
  },
  class_incharge: {
    roleKey: 'class_incharge',
    title: 'Class Incharge Portal',
    subtitle: 'Dedicated Batch Mentorship, Attendance, Results, Leave & Class 360° Console',
    badge: 'Class Incharge Portal',
    email: 'FAC002',
    password: '0002@1988',
    passwordHint: 'Unique Class Incharge Login ID / Employee ID & Password (e.g. FAC002 / INC002)',
    identifierLabel: 'Unique Class Incharge Login ID or Email',
    identifierPlaceholder: 'FAC002, INC002 or incharge@college.edu',
    demoChips: [
      { label: 'FAC002 (Sec A Login ID)', value: 'FAC002', defaultPassword: '0002@1988' },
      { label: 'INC002 (Sec B Login ID)', value: 'INC002', defaultPassword: 'Incharge@123' },
      { label: 'incharge@college.edu', value: 'incharge@college.edu', defaultPassword: 'Incharge@123' }
    ],
    icon: GraduationCap,
    themeGradient: 'from-teal-600 to-cyan-600',
    glowColor: 'bg-teal-600/25',
    accentColor: 'text-teal-400',
    ringColor: 'focus:ring-teal-500/50 focus:border-teal-500',
    buttonGradient: 'from-teal-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 shadow-teal-600/30',
    redirectPath: '/incharge/dashboard',
    desc: 'Identify all class student details, enroll new scholars into your class, and update profiles anytime.'
  },
  incharge: {
    roleKey: 'class_incharge',
    title: 'Class Incharge Portal',
    subtitle: 'Dedicated Batch Mentorship, Attendance, Results, Leave & Class 360° Console',
    badge: 'Class Incharge Portal',
    email: 'FAC002',
    password: '0002@1988',
    passwordHint: 'Unique Class Incharge Login ID / Employee ID & Password (e.g. FAC002 / INC002)',
    identifierLabel: 'Unique Class Incharge Login ID or Email',
    identifierPlaceholder: 'FAC002, INC002 or incharge@college.edu',
    demoChips: [
      { label: 'FAC002 (Sec A Login ID)', value: 'FAC002', defaultPassword: '0002@1988' },
      { label: 'INC002 (Sec B Login ID)', value: 'INC002', defaultPassword: 'Incharge@123' },
      { label: 'incharge@college.edu', value: 'incharge@college.edu', defaultPassword: 'Incharge@123' }
    ],
    icon: GraduationCap,
    themeGradient: 'from-teal-600 to-cyan-600',
    glowColor: 'bg-teal-600/25',
    accentColor: 'text-teal-400',
    ringColor: 'focus:ring-teal-500/50 focus:border-teal-500',
    buttonGradient: 'from-teal-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 shadow-teal-600/30',
    redirectPath: '/incharge/dashboard',
    desc: 'Identify all class student details, enroll new scholars into your class, and update profiles anytime.'
  },
  faculty: {
    roleKey: 'faculty',
    title: 'Faculty & Professor Portal',
    subtitle: 'Classroom Attendance, Internal Marks & Timetable Console',
    badge: 'Faculty Workspace',
    email: 'FAC001',
    password: '0001@1985',
    passwordHint: 'Faculty ID last digits @ Birth year (e.g. 0001@1985 or Faculty@123)',
    identifierLabel: 'Faculty ID / Employee Code or Email',
    identifierPlaceholder: 'FAC001 or faculty@college.edu',
    demoChips: [
      { label: 'FAC001 (Faculty ID)', value: 'FAC001', defaultPassword: '0001@1985' },
      { label: 'faculty@college.edu', value: 'faculty@college.edu', defaultPassword: 'Faculty@123' }
    ],
    icon: GraduationCap,
    themeGradient: 'from-blue-600 to-cyan-600',
    glowColor: 'bg-blue-600/25',
    accentColor: 'text-blue-400',
    ringColor: 'focus:ring-blue-500/50 focus:border-blue-500',
    buttonGradient: 'from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 shadow-blue-600/30',
    redirectPath: '/faculty/dashboard',
    desc: 'Mark daily lecture attendance, enter test marks, and review semester timetables.'
  },
  student: {
    roleKey: 'student',
    title: 'Student Portal',
    subtitle: 'Self-Service Academic Hub, Attendance, Fees Management & AI Advisor',
    badge: 'Student Portal',
    email: 'STU2023101',
    password: '3101@2003',
    passwordHint: 'Roll No last 4 digits @ Birth year (e.g. 3101@2003 or student@123)',
    identifierLabel: 'Roll No / Student ID or Institutional Email',
    identifierPlaceholder: 'STU2023101 or student@college.edu',
    demoChips: [
      { label: 'STU2023101 (Roll No)', value: 'STU2023101', defaultPassword: '3101@2003' },
      { label: 'student@college.edu', value: 'student@college.edu', defaultPassword: '3101@2003' }
    ],
    icon: Users,
    themeGradient: 'from-emerald-600 to-teal-600',
    glowColor: 'bg-emerald-600/25',
    accentColor: 'text-emerald-400',
    ringColor: 'focus:ring-emerald-500/50 focus:border-emerald-500',
    buttonGradient: 'from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-emerald-600/30',
    redirectPath: '/student/dashboard',
    desc: 'Track attendance, view itemized Day Scholar / Hosteller fees, explore AI grade predictions & chat with AI assistant.'
  },
  placement: {
    roleKey: 'placement_officer',
    title: 'Placement Officer Portal',
    subtitle: 'Corporate Relations, Campus Drives & Career Opportunities',
    badge: 'Placement & Career Cell',
    email: 'placement@college.edu',
    password: 'Placement@123',
    passwordHint: 'Placement@123 or Officer Password',
    identifierLabel: 'Placement Officer Email',
    identifierPlaceholder: 'placement@college.edu',
    demoChips: [
      { label: 'placement@college.edu', value: 'placement@college.edu' }
    ],
    icon: Briefcase,
    themeGradient: 'from-amber-600 to-orange-600',
    glowColor: 'bg-amber-600/25',
    accentColor: 'text-amber-400',
    ringColor: 'focus:ring-amber-500/50 focus:border-amber-500',
    buttonGradient: 'from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 shadow-amber-600/30',
    redirectPath: '/placement/dashboard',
    desc: 'Host company recruitment drives, screen eligible candidates, and track corporate placement statistics.'
  },
  fees: {
    roleKey: 'fee_manager',
    title: 'Fees Management Portal',
    subtitle: 'Institutional Fee Billing, Receipts & Settlement Ledger',
    badge: 'Accounts & Fees Cell',
    email: 'FEE001',
    password: 'Fees@123',
    passwordHint: 'Fees Officer Login ID (e.g. FEE001) or fees@college.edu & Fees@123',
    identifierLabel: 'Fees Officer Login ID or Official Email',
    identifierPlaceholder: 'FEE001 or fees@college.edu',
    demoChips: [
      { label: 'FEE001 (Login ID)', value: 'FEE001', defaultPassword: 'Fees@123' },
      { label: 'fees@college.edu', value: 'fees@college.edu', defaultPassword: 'Fees@123' }
    ],
    icon: CreditCard,
    themeGradient: 'from-cyan-600 to-blue-600',
    glowColor: 'bg-cyan-600/25',
    accentColor: 'text-cyan-400',
    ringColor: 'focus:ring-cyan-500/50 focus:border-cyan-500',
    buttonGradient: 'from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 shadow-cyan-600/30',
    redirectPath: '/fees/dashboard',
    desc: 'Assign student & cohort fees, record full or partial settlements, generate PDF receipts & export fee reports.'
  }
};
roleConfigs.fee_manager = roleConfigs.fees;

const RoleLogin = () => {
  const { role } = useParams();
  const navigate = useNavigate();
  const { login, demoLogin, error: authError } = useAuth();

  const configKey = (role || 'student').toLowerCase();
  const config = roleConfigs[configKey] || roleConfigs.student;
  const Icon = config.icon;

  const [identifier, setIdentifier] = useState(config.email);
  const [password, setPassword] = useState(config.password);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setIdentifier(config.email);
    setPassword(config.password);
    setError('');
  }, [configKey, config.email, config.password]);

  const getRoleRedirect = (loggedInRole) => {
    const map = {
      admin: '/admin/dashboard',
      hod: '/hod/dashboard',
      class_incharge: '/incharge/dashboard',
      faculty: '/faculty/dashboard',
      student: '/student/dashboard',
      placement_officer: '/placement/dashboard',
      fee_manager: '/fees/dashboard'
    };
    return map[loggedInRole] || config.redirectPath;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await login(identifier, password, config.roleKey);
      if (res?.success) {
        navigate(getRoleRedirect(res.user?.role));
      } else {
        setError(res?.message || 'Login failed. Please verify your credentials.');
      }
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Login failed. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleAutofillAndLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await demoLogin(config.roleKey);
      if (res?.success) {
        navigate(getRoleRedirect(res.user?.role));
      } else {
        setError(res?.message || '1-Click sign in failed.');
      }
    } catch (err) {
      setError(err?.response?.data?.message || err.message || '1-Click sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Dynamic Background Glow */}
      <div className={`absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 sm:w-[550px] sm:h-[550px] rounded-full blur-3xl pointer-events-none opacity-40 ${config.glowColor}`} />

      {/* Top Bar Navigation */}
      <div className="sm:mx-auto sm:w-full sm:max-w-xl mb-6 flex items-center justify-between relative z-10">
        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors bg-white/5 hover:bg-white/10 px-3.5 py-2 rounded-xl border border-white/10"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>All Role Portals</span>
        </Link>
        <span className="text-[11px] font-mono px-3 py-1 bg-white/5 border border-white/10 rounded-full text-slate-300">
          {config.badge}
        </span>
      </div>

      {/* Main Container */}
      <div className="sm:mx-auto sm:w-full sm:max-w-xl relative z-10">
        <div className="bg-white/10 backdrop-blur-xl border border-white/15 rounded-3xl p-6 sm:p-9 shadow-2xl space-y-6">
          {/* Header */}
          <div className="flex items-center gap-4 border-b border-white/10 pb-5">
            <div className={`w-14 h-14 rounded-2xl bg-gradient-to-tr ${config.themeGradient} flex items-center justify-center text-white shadow-xl shrink-0`}>
              <Icon className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">{config.title}</h2>
              <p className="text-xs text-slate-400 mt-0.5">{config.subtitle}</p>
            </div>
          </div>

          {/* Quick Demo 1-Click Banner */}
          <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs space-y-1.5">
              <span className="font-bold text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                Quick Login Identifiers
              </span>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {config.demoChips?.map((chip) => (
                  <button
                    key={chip.value}
                    type="button"
                    onClick={() => { setIdentifier(chip.value); setPassword(chip.defaultPassword || config.password); }}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-mono text-slate-200 hover:text-white transition-all"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={handleAutofillAndLogin}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 shrink-0 min-h-[38px] touch-manipulation"
            >
              <KeyRound className="w-3.5 h-3.5 text-amber-300" />
              <span>1-Click Sign In</span>
            </button>
          </div>

          {/* Error Message */}
          {(error || authError) && (
            <div className="p-3 bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-medium rounded-xl">
              {error || authError}
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                {config.identifierLabel || 'Institutional Email or ID'}
              </label>
              <div className="relative">
                <IdCard className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={config.identifierPlaceholder || `e.g. ${config.email}`}
                  required
                  className={`w-full pl-10 pr-4 py-2.5 bg-slate-900/80 border border-slate-700/80 rounded-xl text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 ${config.ringColor} transition-all`}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Password
                </label>
                <span className="text-[11px] text-teal-300/90 font-mono">
                  {config.passwordHint}
                </span>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className={`w-full pl-10 pr-4 py-2.5 bg-slate-900/80 border border-slate-700/80 rounded-xl text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 ${config.ringColor} transition-all`}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3 rounded-xl bg-gradient-to-r ${config.buttonGradient} text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-all transform active:scale-[0.99] disabled:opacity-60 min-h-[44px] touch-manipulation`}
            >
              {loading ? (
                <span>Authenticating...</span>
              ) : (
                <>
                  <span>Sign In to {config.badge}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Feature Highlights */}
          <div className="pt-4 border-t border-white/10">
            <p className="text-[11px] text-slate-400 leading-relaxed">
              <strong className="text-slate-300">Portal Capabilities:</strong> {config.desc}
            </p>
          </div>
        </div>

        {/* Footer info */}
        <div className="text-center mt-6 text-xs text-slate-500">
          Smart College ERP Platform • AI Powered Multi-Identifier Authentication
        </div>
      </div>
    </div>
  );
};

export default RoleLogin;
