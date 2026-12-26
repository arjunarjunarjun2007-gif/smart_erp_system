import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Building2,
  BookOpen,
  CalendarCheck,
  CreditCard,
  Calendar,
  Briefcase,
  Megaphone,
  Sparkles,
  Bot,
  LogOut,
  Menu,
  X,
  Bell,
  ChevronDown,
  UserCheck,
  BookMarked,
  ArrowRightLeft,
  Search,
  Award,
  BarChart3
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import RoleBadge from '../components/RoleBadge';
import NotificationDrawer from '../components/NotificationDrawer';
import AIChatbotWidget from '../components/AIChatbotWidget';

const navMenusByRole = {
  admin: [
    { label: 'Overview', path: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Admin Profile', path: '/admin/profile', icon: Users },
    { label: 'Students', path: '/admin/students', icon: Users },
    { label: 'Faculty', path: '/admin/faculty', icon: GraduationCap },
    { label: 'HOD Management', path: '/admin/hods', icon: UserCheck },
    { label: 'Class Incharge Management', path: '/admin/class-incharges', icon: UserCheck },
    { label: 'Departments', path: '/admin/departments', icon: Building2 },
    { label: 'Subjects', path: '/admin/subjects', icon: BookOpen },
    { label: 'Attendance', path: '/admin/attendance', icon: CalendarCheck },
    { label: 'Academic Performance', path: '/admin/academics', icon: Award },
    { label: 'Fees Management', path: '/admin/fees', icon: CreditCard },
    { label: 'Timetable', path: '/admin/timetable', icon: Calendar },
    { label: 'Placements', path: '/admin/placements', icon: Briefcase },
    { label: 'Announcements', path: '/admin/announcements', icon: Megaphone },
    { label: 'AI Analytics', path: '/admin/ai-analytics', icon: Sparkles, badge: 'AI' },
    { label: 'Admin AI Assistant', path: '/admin/ai-assistant', icon: Bot, badge: 'AI' },
  ],
  hod: [
    { label: 'HOD Console', path: '/hod/dashboard', icon: LayoutDashboard },
    { label: 'HOD Profile', path: '/hod/profile', icon: Users },
    { label: 'Department Students', path: '/hod/students', icon: Users },
    { label: 'Department Faculty', path: '/hod/faculty', icon: GraduationCap },
    { label: 'Academics & Results', path: '/hod/academics', icon: BookMarked },
    { label: 'Student Fees', path: '/hod/fees', icon: CreditCard },
    { label: 'Placements', path: '/hod/placements', icon: Briefcase },
    { label: 'Schedule Timetable', path: '/hod/timetable', icon: Calendar },
    { label: 'Announcements', path: '/hod/announcements', icon: Megaphone },
    { label: 'AI Assistant', path: '/hod/ai-assistant', icon: Bot, badge: 'AI' },
  ],
  class_incharge: [
    { label: 'Class Overview', path: '/incharge/dashboard', icon: LayoutDashboard },
    { label: 'Class Students 360°', path: '/incharge/students', icon: Users, badge: 'Roster' },
    { label: 'Student Fees & Bills', path: '/incharge/fees', icon: CreditCard },
    { label: 'Leave Requests', path: '/incharge/leaves', icon: CalendarCheck },
    { label: 'Attendance Analytics', path: '/incharge/attendance', icon: CalendarCheck },
    { label: 'Marks & CGPA', path: '/incharge/academics', icon: BookMarked },
    { label: 'Placements', path: '/incharge/placements', icon: Briefcase },
    { label: 'My Subjects', path: '/faculty/subjects', icon: BookOpen },
    { label: 'Mark Attendance', path: '/faculty/attendance', icon: CalendarCheck },
    { label: 'Attendance Analytics', path: '/faculty/attendance-analytics', icon: BarChart3 },
    { label: 'Enter Marks', path: '/faculty/marks', icon: BookMarked },
    { label: 'Schedule & Timetable', path: '/faculty/timetable', icon: Calendar },
    { label: 'My Profile', path: '/faculty/profile', icon: Users },
    { label: 'Announcements', path: '/incharge/announcements', icon: Megaphone },
    { label: 'AI Assistant', path: '/incharge/ai-assistant', icon: Bot, badge: 'AI' },
  ],
  faculty: [
    { label: 'Dashboard', path: '/faculty/dashboard', icon: LayoutDashboard },
    { label: 'My Profile', path: '/faculty/profile', icon: Users },
    { label: 'My Subjects', path: '/faculty/subjects', icon: BookOpen },
    { label: 'Mark Attendance', path: '/faculty/attendance', icon: CalendarCheck },
    { label: 'Attendance Analytics', path: '/faculty/attendance-analytics', icon: BarChart3 },
    { label: 'Enter Marks', path: '/faculty/marks', icon: BookMarked },
    { label: 'Schedule & Timetable', path: '/faculty/timetable', icon: Calendar },
    { label: 'Announcements', path: '/faculty/announcements', icon: Megaphone },
  ],
  student: [
    { label: 'Dashboard', path: '/student/dashboard', icon: LayoutDashboard },
    { label: 'My Profile', path: '/student/profile', icon: Users },
    { label: 'Attendance Tracker', path: '/student/attendance', icon: CalendarCheck },
    { label: 'Marks & Results', path: '/student/marks', icon: BookMarked },
    { label: 'Timetable', path: '/student/timetable', icon: Calendar },
    { label: 'Fees Management', path: '/student/fees', icon: CreditCard },
    { label: 'Placement Hub', path: '/student/placements', icon: Briefcase },
    { label: 'Announcements', path: '/student/announcements', icon: Megaphone },
    { label: 'AI Assistant', path: '/student/chatbot', icon: Bot, badge: 'AI' },
  ],
  placement_officer: [
    { label: 'Dashboard', path: '/placement/dashboard', icon: LayoutDashboard },
    { label: 'Companies', path: '/placement/companies', icon: Building2 },
    { label: 'Placement Drives', path: '/placement/drives', icon: Briefcase },
    { label: 'Eligible Candidates', path: '/placement/candidates', icon: UserCheck },
    { label: 'Placement Analytics', path: '/placement/analytics', icon: Sparkles, badge: 'AI' },
    { label: 'Placement Records', path: '/placement/records', icon: Award },
    { label: 'Announcements', path: '/placement/announcements', icon: Megaphone },
    { label: 'AI Placement Assistant', path: '/placement/ai-assistant', icon: Bot, badge: 'AI' },
  ],
  fee_manager: [
    { label: 'Fees Overview', path: '/fees/dashboard', icon: CreditCard },
    { label: 'Student Fee Details', path: '/fees/students', icon: Users },
    { label: 'Our Details / Profile', path: '/fees/profile', icon: UserCheck },
    { label: 'Announcements', path: '/fees/announcements', icon: Megaphone },
    { label: 'AI Fees Assistant', path: '/fees/ai-assistant', icon: Bot, badge: 'AI' },
  ],
};

// Bottom navigation shortcuts for mobile screens
const mobileBottomTabsByRole = {
  admin: [
    { label: 'Home', path: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Students', path: '/admin/students', icon: Users },
    { label: 'Attendance', path: '/admin/attendance', icon: CalendarCheck },
    { label: 'AI Insights', path: '/admin/ai-analytics', icon: Sparkles },
  ],
  hod: [
    { label: 'Home', path: '/hod/dashboard', icon: LayoutDashboard },
    { label: 'Students', path: '/hod/students', icon: Users },
    { label: 'Faculty', path: '/hod/faculty', icon: GraduationCap },
    { label: 'Schedule', path: '/hod/timetable', icon: Calendar },
  ],
  class_incharge: [
    { label: 'Home', path: '/incharge/dashboard', icon: LayoutDashboard },
    { label: 'Students', path: '/incharge/students', icon: Users },
    { label: 'Attendance', path: '/faculty/attendance', icon: CalendarCheck },
    { label: 'Marks', path: '/faculty/marks', icon: BookMarked },
  ],
  faculty: [
    { label: 'Home', path: '/faculty/dashboard', icon: LayoutDashboard },
    { label: 'Attendance', path: '/faculty/attendance', icon: CalendarCheck },
    { label: 'Marks', path: '/faculty/marks', icon: BookMarked },
    { label: 'Schedule', path: '/faculty/timetable', icon: Calendar },
  ],
  student: [
    { label: 'Home', path: '/student/dashboard', icon: LayoutDashboard },
    { label: 'Attendance', path: '/student/attendance', icon: CalendarCheck },
    { label: 'Results', path: '/student/marks', icon: BookMarked },
    { label: 'Placements', path: '/student/placements', icon: Briefcase },
    { label: 'AI Advisor', path: '/student/chatbot', icon: Bot },
  ],
  placement_officer: [
    { label: 'Home', path: '/placement/dashboard', icon: LayoutDashboard },
    { label: 'Companies', path: '/placement/companies', icon: Building2 },
    { label: 'Drives', path: '/placement/drives', icon: Briefcase },
    { label: 'Candidates', path: '/placement/candidates', icon: UserCheck },
  ],
  fee_manager: [
    { label: 'Fees', path: '/fees/dashboard', icon: CreditCard },
    { label: 'Students', path: '/fees/students', icon: Users },
    { label: 'Profile', path: '/fees/profile', icon: UserCheck },
    { label: 'Notices', path: '/fees/announcements', icon: Megaphone },
  ],
};

const AppLayout = () => {
  const { user, logout, demoLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setUserDropdownOpen(false);
  }, [location.pathname]);

  const menuItems = navMenusByRole[user?.role] || navMenusByRole.student;
  const bottomTabs = mobileBottomTabsByRole[user?.role] || mobileBottomTabsByRole.student;

  const handleRoleSwitch = async (role) => {
    setUserDropdownOpen(false);
    setMobileMenuOpen(false);
    await demoLogin(role);
  };

  const handleNavigation = (path) => {
    navigate(path);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans selection:bg-brand-500 selection:text-white pb-16 md:pb-0">
      {/* Mobile Drawer Overlay Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs transition-opacity lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Main App Container */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar (Desktop Persistent & Mobile Touch Drawer) */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 z-50 w-72 sm:w-64 bg-navy-900 text-slate-300 flex flex-col border-r border-slate-800 shadow-2xl lg:shadow-none transition-transform duration-300 ease-in-out lg:translate-x-0 ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {/* Logo & Brand Header */}
          <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between">
            <div
              onClick={() => handleNavigation(menuItems[0]?.path || '/')}
              className="flex items-center gap-3 cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 via-brand-500 to-indigo-500 flex items-center justify-center text-white font-black text-xl shadow-lg shadow-brand-600/30 group-hover:scale-105 transition-transform">
                E
              </div>
              <div>
                <h1 className="font-extrabold text-white text-base tracking-tight leading-none">EduSmart ERP</h1>
                <span className="text-[10px] text-brand-400 font-semibold tracking-wider uppercase">AI Academic OS</span>
              </div>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 lg:hidden touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Close Navigation Menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* User Role Strip */}
          <div className="px-4 sm:px-5 py-3 bg-slate-950/40 border-b border-slate-800/80 flex items-center justify-between">
            <RoleBadge role={user?.role} size="sm" />
            <span className="text-[11px] text-slate-400 font-medium truncate max-w-[120px]">{user?.name}</span>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-1 text-xs font-semibold touch-scroll">
            {menuItems.map((item, idx) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <button
                  key={idx}
                  onClick={() => handleNavigation(item.path)}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl transition-all min-h-[44px] text-left touch-card ${
                    isActive
                      ? 'bg-gradient-to-r from-brand-600 to-indigo-600 text-white font-bold shadow-md shadow-brand-600/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="px-1.5 py-0.5 bg-brand-400/20 text-brand-300 border border-brand-400/40 rounded-full text-[9px] font-extrabold tracking-wide">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* 1-Click Demo Role Switcher in Drawer */}
          <div className="p-3 sm:p-4 border-t border-slate-800/80 bg-slate-950/40">
            <p className="text-[10px] uppercase font-bold text-slate-400 mb-2 tracking-wider flex items-center gap-1.5">
              <ArrowRightLeft className="w-3 h-3 text-brand-400" />
              1-Click Role Switch (Demo)
            </p>
            <div className="grid grid-cols-3 gap-1.5 text-[10px]">
              <button
                onClick={() => handleRoleSwitch('admin')}
                className={`px-2 py-1.5 rounded-xl border text-center font-bold transition-all min-h-[34px] active:scale-95 ${
                  user?.role === 'admin'
                    ? 'bg-purple-900/60 text-purple-200 border-purple-500 shadow-xs'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white hover:bg-slate-800'
                }`}
              >
                Admin
              </button>
              <button
                onClick={() => handleRoleSwitch('hod')}
                className={`px-2 py-1.5 rounded-xl border text-center font-bold transition-all min-h-[34px] active:scale-95 ${
                  user?.role === 'hod'
                    ? 'bg-indigo-900/60 text-indigo-200 border-indigo-500 shadow-xs'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white hover:bg-slate-800'
                }`}
              >
                HOD
              </button>
              <button
                onClick={() => handleRoleSwitch('class_incharge')}
                className={`px-2 py-1.5 rounded-xl border text-center font-bold transition-all min-h-[34px] active:scale-95 ${
                  user?.role === 'class_incharge'
                    ? 'bg-teal-900/60 text-teal-200 border-teal-500 shadow-xs'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white hover:bg-slate-800'
                }`}
              >
                Incharge
              </button>
              <button
                onClick={() => handleRoleSwitch('faculty')}
                className={`px-2 py-1.5 rounded-xl border text-center font-bold transition-all min-h-[34px] active:scale-95 ${
                  user?.role === 'faculty'
                    ? 'bg-blue-900/60 text-blue-200 border-blue-500 shadow-xs'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white hover:bg-slate-800'
                }`}
              >
                Faculty
              </button>
              <button
                onClick={() => handleRoleSwitch('student')}
                className={`px-2 py-1.5 rounded-xl border text-center font-bold transition-all min-h-[34px] active:scale-95 ${
                  user?.role === 'student'
                    ? 'bg-emerald-900/60 text-emerald-200 border-emerald-500 shadow-xs'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white hover:bg-slate-800'
                }`}
              >
                Student
              </button>
              <button
                onClick={() => handleRoleSwitch('placement_officer')}
                className={`px-2 py-1.5 rounded-xl border text-center font-bold transition-all min-h-[34px] active:scale-95 ${
                  user?.role === 'placement_officer'
                    ? 'bg-amber-900/60 text-amber-200 border-amber-500 shadow-xs'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white hover:bg-slate-800'
                }`}
              >
                Placement
              </button>
              <button
                onClick={() => handleRoleSwitch('fee_manager')}
                className={`px-2 py-1.5 rounded-xl border text-center font-bold transition-all min-h-[34px] active:scale-95 col-span-3 ${
                  user?.role === 'fee_manager'
                    ? 'bg-cyan-900/60 text-cyan-200 border-cyan-500 shadow-xs'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white hover:bg-slate-800'
                }`}
              >
                Fees Portal (FEE001)
              </button>
            </div>
          </div>

          {/* User Profile Bar */}
          <div className="p-3 sm:p-4 border-t border-slate-800 flex items-center justify-between bg-slate-950/70">
            <div
              onClick={() => {
                if (user?.role === 'admin') navigate('/admin/profile');
                else if (user?.role === 'hod') navigate('/hod/profile');
                else if (user?.role === 'faculty' || user?.role === 'class_incharge') navigate('/faculty/profile');
                else if (user?.role === 'student') navigate('/student/profile');
                else if (user?.role === 'fee_manager') navigate('/fees/profile');
                else navigate(menuItems[0]?.path || '/');
              }}
              className="flex items-center gap-2.5 overflow-hidden cursor-pointer group flex-1 mr-2"
              title="View Profile"
            >
              <div className="w-8 h-8 rounded-xl bg-brand-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-inner group-hover:scale-105 transition-transform">
                {user?.name?.[0] || 'U'}
              </div>
              <div className="truncate">
                <p className="text-xs font-bold text-white truncate group-hover:text-brand-300 transition-colors">{user?.name}</p>
                <p className="text-[10px] text-slate-400 truncate">{user?.email}</p>
              </div>
            </div>
            <button
              onClick={logout}
              title="Sign Out"
              className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-xl transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center touch-manipulation"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </aside>

        {/* Content Viewport */}
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto touch-scroll">
          {/* Top Bar Navigation */}
          <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between shadow-2xs">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="p-2 text-slate-700 hover:bg-slate-100 rounded-xl lg:hidden touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
                aria-label="Open Navigation Menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-brand-600 text-white flex items-center justify-center font-black text-sm lg:hidden shadow-xs">
                  E
                </div>
                <div>
                  <h2 className="text-xs sm:text-sm font-bold text-slate-800 leading-tight">
                    Smart College ERP •{' '}
                    <span className="text-brand-600">
                      {user?.role === 'student'
                        ? 'Student Portal'
                        : user?.role === 'admin'
                        ? 'Admin Portal'
                        : user?.role === 'hod'
                        ? 'HOD Portal'
                        : user?.role === 'class_incharge'
                        ? 'Class Incharge Portal'
                        : user?.role === 'faculty'
                        ? 'Faculty Portal'
                        : user?.role === 'fee_manager'
                        ? 'Fees Management Portal'
                        : 'Placement Portal'}
                    </span>
                  </h2>
                  <p className="text-[10px] sm:text-[11px] text-slate-500 hidden xs:block">Academic Year 2025-2026 • Campus Live</p>
                </div>
              </div>
            </div>

            {/* Right Nav Items */}
            <div className="flex items-center gap-1.5 sm:gap-3">
              {/* Notification Bell */}
              <button
                onClick={() => setNotificationsOpen(true)}
                className="relative p-2.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-2xl transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center touch-manipulation"
                title="Notifications"
                aria-label="View notifications"
              >
                <Bell className="w-5 h-5" />
                <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-rose-500 rounded-full ring-2 ring-white"></span>
              </button>

              {/* User Profile Pill Menu */}
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 bg-slate-100 hover:bg-slate-200/80 border border-slate-200 rounded-2xl transition-all min-h-[40px] touch-manipulation active:scale-98"
                >
                  <div className="w-7 h-7 rounded-full bg-brand-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                    {user?.name?.[0] || 'U'}
                  </div>
                  <div className="text-left hidden md:block">
                    <p className="text-xs font-bold text-slate-800 leading-tight">{user?.name?.split(' ')[0]}</p>
                    <p className="text-[10px] text-slate-500 capitalize">{user?.role?.replace('_', ' ')}</p>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                </button>

                {/* Dropdown Menu */}
                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 text-xs animate-in fade-in zoom-in-95 duration-100">
                    <div className="px-4 py-2.5 border-b border-slate-100">
                      <p className="font-bold text-slate-800 text-sm truncate">{user?.name}</p>
                      <p className="text-[10px] text-slate-400 truncate">{user?.email}</p>
                      <div className="mt-2">
                        <RoleBadge role={user?.role} size="sm" />
                      </div>
                    </div>

                    <div className="py-1">
                      <button
                        onClick={() => {
                          setUserDropdownOpen(false);
                          if (user?.role === 'admin') navigate('/admin/profile');
                          else if (user?.role === 'hod') navigate('/hod/profile');
                          else if (user?.role === 'faculty' || user?.role === 'class_incharge') navigate('/faculty/profile');
                          else if (user?.role === 'student') navigate('/student/profile');
                          else if (user?.role === 'fee_manager') navigate('/fees/profile');
                          else navigate(menuItems[0]?.path || '/');
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-slate-700 hover:bg-slate-50 font-medium text-left"
                      >
                        <Users className="w-4 h-4 text-slate-400" />
                        <span>My Account Profile</span>
                      </button>
                    </div>

                    <div className="border-t border-slate-100 pt-1">
                      <button
                        onClick={logout}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-rose-600 hover:bg-rose-50 font-semibold text-left"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Page Body Viewport */}
          <main className="flex-1 p-3 sm:p-5 lg:p-8 max-w-7xl w-full mx-auto">
            <Outlet />
          </main>
        </div>
      </div>

      {/* Floating Student AI Chatbot Assistant */}
      <AIChatbotWidget />

      {/* Mobile Bottom Navigation Bar (Android & iOS Touch Optimized) */}
      <div className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-lg border-t border-slate-200 px-2 py-1.5 flex items-center justify-around md:hidden shadow-lg bottom-safe">
        {bottomTabs.map((tab, idx) => {
          const Icon = tab.icon;
          const isActive = location.pathname === tab.path;
          return (
            <button
              key={idx}
              onClick={() => handleNavigation(tab.path)}
              className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all min-h-[44px] min-w-[54px] touch-manipulation ${
                isActive
                  ? 'text-brand-600 font-bold scale-105'
                  : 'text-slate-400 hover:text-slate-600 font-medium'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-brand-600 stroke-[2.5]' : 'text-slate-400'}`} />
              <span className="text-[10px] mt-0.5 tracking-tight truncate max-w-[60px]">{tab.label}</span>
              {isActive && <span className="w-1 h-1 bg-brand-600 rounded-full mt-0.5" />}
            </button>
          );
        })}
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-slate-400 hover:text-slate-600 font-medium min-h-[44px] min-w-[54px] touch-manipulation"
        >
          <Menu className="w-5 h-5 text-slate-400" />
          <span className="text-[10px] mt-0.5 tracking-tight">More</span>
        </button>
      </div>

      {/* Notifications Drawer */}
      <NotificationDrawer isOpen={notificationsOpen} onClose={() => setNotificationsOpen(false)} />
    </div>
  );
};

export default AppLayout;
