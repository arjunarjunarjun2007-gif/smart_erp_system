import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  Search,
  Mail,
  Phone,
  BookOpen,
  Award,
  Calendar,
  Building2,
  CheckCircle2,
  AlertCircle,
  Plus,
  Edit2,
  Trash2
} from 'lucide-react';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import { facultyAPI, subjectAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const HODFaculty = () => {
  const { user } = useAuth();
  const [facultyList, setFacultyList] = useState([]);
  const [availableSubjects, setAvailableSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals & form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedFaculty, setSelectedFaculty] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [formData, setFormData] = useState({
    facultyId: '',
    name: '',
    email: '',
    phone: '',
    dob: '1985-05-14',
    designation: 'Assistant Professor',
    qualification: 'M.Tech / Ph.D in Computer Science',
    experienceYears: 5,
    assignedSubjects: []
  });

  const fetchFaculty = async () => {
    setLoading(true);
    try {
      // Backend automatically scopes to HOD's department when role is 'hod'
      const res = await facultyAPI.getAll({ search: searchTerm });
      if (res.data.success) {
        setFacultyList(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load department faculty:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSubjects = async () => {
    try {
      const res = await subjectAPI.getAll();
      if (res.data.success) {
        setAvailableSubjects(res.data.data);
      }
    } catch (err) {
      console.warn('Failed to load department subjects:', err.message);
    }
  };

  useEffect(() => {
    fetchFaculty();
    fetchSubjects();
  }, []);

  useEffect(() => {
    fetchFaculty();
  }, [searchTerm]);

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setSelectedFaculty(null);
    setFormData({
      facultyId: `FAC${Math.floor(100 + Math.random() * 900)}`,
      name: '',
      email: '',
      phone: '+91 98450 00000',
      dob: '1985-05-14',
      designation: 'Assistant Professor',
      qualification: 'M.Tech / Ph.D in Engineering',
      experienceYears: 5,
      assignedSubjects: []
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (fac) => {
    setIsEditMode(true);
    setSelectedFaculty(fac);
    setFormData({
      facultyId: fac.facultyId,
      name: fac.name,
      email: fac.email,
      phone: fac.phone,
      dob: fac.dob ? new Date(fac.dob).toISOString().split('T')[0] : '1985-05-14',
      designation: fac.designation,
      qualification: fac.qualification || 'M.Tech / Ph.D',
      experienceYears: fac.experienceYears || 5,
      assignedSubjects: (fac.assignedSubjects || []).map(s => s._id || s)
    });
    setIsModalOpen(true);
  };

  const toggleSubject = (subId) => {
    setFormData(prev => {
      const current = prev.assignedSubjects || [];
      if (current.includes(subId)) {
        return { ...prev, assignedSubjects: current.filter(id => id !== subId) };
      } else {
        return { ...prev, assignedSubjects: [...current, subId] };
      }
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setErrorMsg('');
    try {
      if (isEditMode) {
        await facultyAPI.update(selectedFaculty._id, formData);
        setFeedbackMsg(`Faculty member "${formData.name}" updated successfully.`);
      } else {
        await facultyAPI.create(formData);
        setFeedbackMsg(`Faculty member "${formData.name}" created and onboarded.`);
      }
      setIsModalOpen(false);
      fetchFaculty();
      setTimeout(() => setFeedbackMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to save department faculty');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to remove "${name}" from the department faculty roster?`)) {
      try {
        await facultyAPI.delete(id);
        setFeedbackMsg(`Faculty member "${name}" removed successfully.`);
        fetchFaculty();
        setTimeout(() => setFeedbackMsg(''), 4000);
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to remove faculty');
      }
    }
  };

  const columns = [
    {
      header: 'Faculty Member',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-xs">
            {row.name?.[0] || 'F'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900">{row.name}</span>
              {row.isHOD && (
                <span className="px-2 py-0.2 rounded-full text-[9px] font-extrabold bg-indigo-100 text-indigo-800 border border-indigo-200">
                  HOD
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-mono">
              <span>{row.facultyId}</span>
              {row.dob && (
                <span className="text-[10px] text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded font-sans font-semibold">
                  DOB: {new Date(row.dob).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                </span>
              )}
            </div>
          </div>
        </div>
      )
    },
    {
      header: 'Designation & Qualifications',
      render: (row) => (
        <div>
          <span className="font-semibold text-slate-800 text-xs">{row.designation}</span>
          <span className="block text-[11px] text-slate-500">{row.qualification}</span>
        </div>
      )
    },
    {
      header: 'Experience',
      render: (row) => (
        <span className="font-bold text-slate-700 text-xs">
          {row.experienceYears || 5} Years Exp
        </span>
      )
    },
    {
      header: 'Assigned Subjects & Teaching Workload',
      render: (row) => (
        <div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {row.assignedSubjects?.map((sub) => (
              <span
                key={sub._id}
                className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200"
              >
                {sub.code}: {sub.name}
              </span>
            ))}
          </div>
          <span className="block text-[10px] text-slate-400 mt-1">
            {row.assignedSubjects?.length || 0} active courses this semester
          </span>
        </div>
      )
    },
    {
      header: 'Contact',
      render: (row) => (
        <div className="space-y-0.5 text-xs text-slate-600">
          <div className="flex items-center gap-1 text-[11px]">
            <Mail className="w-3 h-3 text-slate-400" />
            <span>{row.email}</span>
          </div>
          <div className="flex items-center gap-1 text-[11px]">
            <Phone className="w-3 h-3 text-slate-400" />
            <span>{row.phone}</span>
          </div>
        </div>
      )
    },
    {
      header: 'Actions',
      className: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            onClick={() => handleOpenEdit(row)}
            title="Edit Faculty Details"
            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          {!row.isHOD && (
            <button
              onClick={() => handleDelete(row._id, row.name)}
              title="Remove Faculty"
              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6 animate-fade-in max-w-7xl mx-auto">
      {/* Success/Error Alerts */}
      {feedbackMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-semibold flex items-center gap-2 shadow-xs animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          {feedbackMsg}
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs font-semibold flex items-center gap-2 shadow-xs animate-fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          {errorMsg}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Building2 className="w-4 h-4 text-brand-600" />
            <span className="text-xs font-bold text-brand-700 uppercase tracking-wider">Departmental Faculty Directory</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Department Faculty & Workload</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Supervise, onboard, and manage professors, lecturers, course assignments, and teaching schedules in your department
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-brand-600/20 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Department Faculty</span>
        </button>
      </div>

      {/* Main Table */}
      <DataTable
        columns={columns}
        data={facultyList}
        loading={loading}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Search department faculty by name, ID, designation..."
        emptyMessage="No department faculty found"
      />

      {/* Add / Edit Faculty Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={isEditMode ? `Edit Faculty: ${selectedFaculty?.name}` : 'Add Department Faculty Member'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Faculty ID</label>
              <input
                type="text"
                value={formData.facultyId}
                onChange={(e) => setFormData({ ...formData, facultyId: e.target.value })}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Full Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                placeholder="Dr. Rajesh Kumar"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Email Address</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
                placeholder="faculty@college.edu"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Phone Number</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                required
                placeholder="+91 98450 12345"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Date of Birth (DOB)</label>
              <input
                type="date"
                value={formData.dob}
                onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Designation</label>
              <select
                value={formData.designation}
                onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-brand-500"
              >
                <option value="Professor">Professor</option>
                <option value="Associate Professor">Associate Professor</option>
                <option value="Assistant Professor">Assistant Professor</option>
                <option value="Lecturer">Lecturer</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Qualification</label>
              <input
                type="text"
                value={formData.qualification}
                onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                placeholder="e.g. Ph.D in Computer Science"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-brand-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Teaching Experience (Years)</label>
              <input
                type="number"
                min="0"
                max="60"
                value={formData.experienceYears}
                onChange={(e) => setFormData({ ...formData, experienceYears: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-brand-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Assign Department Courses / Subjects
            </label>
            <div className="max-h-40 overflow-y-auto p-3 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 gap-2">
              {availableSubjects.map((sub) => {
                const isSelected = formData.assignedSubjects?.includes(sub._id);
                return (
                  <button
                    key={sub._id}
                    type="button"
                    onClick={() => toggleSubject(sub._id)}
                    className={`flex items-center justify-between p-2 rounded-lg border text-left text-xs transition-all ${
                      isSelected
                        ? 'bg-brand-50 border-brand-300 text-brand-900 font-bold'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="truncate">{sub.code}: {sub.name}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-md shrink-0 ml-1 ${isSelected ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                      Sem {sub.semester || 1}
                    </span>
                  </button>
                );
              })}
              {availableSubjects.length === 0 && (
                <span className="text-xs text-slate-400 col-span-2 py-2 text-center">No department subjects found</span>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-slate-500 text-xs font-semibold hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={formLoading}
              className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-600/20 disabled:opacity-60"
            >
              {formLoading ? 'Saving...' : isEditMode ? 'Update Faculty' : 'Save & Onboard'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default HODFaculty;
