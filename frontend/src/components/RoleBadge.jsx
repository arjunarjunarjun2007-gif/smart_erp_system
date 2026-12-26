import React from 'react';

const roleStyles = {
  admin: {
    label: 'System Admin',
    bg: 'bg-purple-100 text-purple-700 border-purple-200',
    dot: 'bg-purple-500'
  },
  hod: {
    label: 'Head of Department (HOD)',
    bg: 'bg-indigo-100 text-indigo-700 border-indigo-200',
    dot: 'bg-indigo-500'
  },
  class_incharge: {
    label: 'Class Incharge / Advisor',
    bg: 'bg-teal-100 text-teal-700 border-teal-200',
    dot: 'bg-teal-500'
  },
  faculty: {
    label: 'Faculty / Professor',
    bg: 'bg-blue-100 text-blue-700 border-blue-200',
    dot: 'bg-blue-500'
  },
  student: {
    label: 'Student',
    bg: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500'
  },
  placement_officer: {
    label: 'Placement Officer',
    bg: 'bg-amber-100 text-amber-700 border-amber-200',
    dot: 'bg-amber-500'
  },
  fee_manager: {
    label: 'Fees Management Officer',
    bg: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    dot: 'bg-cyan-500'
  }
};

const RoleBadge = ({ role, size = 'md' }) => {
  const current = roleStyles[role] || {
    label: role,
    bg: 'bg-gray-100 text-gray-700 border-gray-200',
    dot: 'bg-gray-400'
  };

  const sizeClass = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-xs sm:text-sm';

  return (
    <span className={`inline-flex items-center gap-1.5 font-medium rounded-full border ${current.bg} ${sizeClass}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${current.dot}`}></span>
      {current.label}
    </span>
  );
};

export default RoleBadge;
