import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  Plus,
  Edit2,
  Trash2,
  Mail,
  Phone,
  Building2,
  BookOpen
} from 'lucide-react';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import { facultyAPI, departmentAPI, subjectAPI } from '../../services/api';

const FacultyManagement = () => {
  const [facultyList, setFacultyList] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [availableSubjects, setAvailableSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('');

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedFaculty, setSelectedFaculty] = useState(null);
  const [formData, setFormData] = useState({
    facultyId: '',
    name: '',
    email: '',
    phone: '',
    dob: '1985-05-14',
    department: '',
    designation: 'Assistant Professor',
    qualification: 'Ph.D in AI & Algorithms',
    experienceYears: 6,
    assignedSubjects: []
  });
  const [formLoading, setFormLoading] = useState(false);

  const fetchFaculty = async () => {
    setLoading(true);
    try {
      const res = await facultyAPI.getAll({ search: searchTerm, department: selectedDept });
      if (res.data.success) {
        setFacultyList(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    try {
      const res = await departmentAPI.getAll();
      if (res.data.success) {
        setDepartments(res.data.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchSubjects = async () => {
    try {
      const subRes = await subjectAPI.getAll();
      if (subRes.data.success) {
        setAvailableSubjects(subRes.data.data);
      }
    } catch (err) {
      console.warn('Could not load subjects:', err.message);
    }
  };

  useEffect(() => {
    fetchDepartments();
    fetchSubjects();
  }, []);

  useEffect(() => {
    fetchFaculty();
  }, [searchTerm, selectedDept]);

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setFormData({
      facultyId: `FAC${Math.floor(100 + Math.random() * 900)}`,
      name: '',
      email: '',
      phone: '+91 98765 00000',
      dob: '1985-05-14',
      department: departments[0]?._id || '',
      designation: 'Assistant Professor',
      qualification: 'Ph.D in Computer Science',
      experienceYears: 6,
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
      department: fac.department?._id || fac.department,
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
    try {
      if (isEditMode) {
        await facultyAPI.update(selectedFaculty._id, formData);
      } else {
        await facultyAPI.create(formData);
      }
      setIsModalOpen(false);
      fetchFaculty();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save faculty record');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Delete faculty member "${name}"?`)) {
      try {
        await facultyAPI.delete(id);
        fetchFaculty();
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to delete faculty');
      }
    }
  };

  const columns = [
    {
      header: 'Faculty Member',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
            {row.name?.[0] || 'F'}
          </div>
          <div>
            <h4 className="font-bold text-slate-900">{row.name}</h4>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-mono">
              <span>{row.facultyId} • {row.designation}</span>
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
      header: 'Department',
      render: (row) => (
        <span className="font-semibold text-slate-800">{row.department?.name || 'Department'}</span>
      )
    },
    {
      header: 'Assigned Subjects',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          {row.assignedSubjects?.length > 0 ? (
            row.assignedSubjects.map((s) => (
              <span key={s._id} className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-medium">
                {s.code || s.name}
              </span>
            ))
          ) : (
            <span className="text-slate-400 text-xs">None assigned</span>
          )}
        </div>
      )
    },
    {
      header: 'Contact Info',
      render: (row) => (
        <div className="text-xs text-slate-500 space-y-0.5">
          <p className="flex items-center gap-1"><Mail className="w-3 h-3 text-slate-400" /> {row.email}</p>
          <p className="flex items-center gap-1"><Phone className="w-3 h-3 text-slate-400" /> {row.phone}</p>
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
            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-slate-100 rounded-lg"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleDelete(row._id, row.name)}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 rounded-lg"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Faculty & Professorial Directory</h1>
          <p className="text-xs text-slate-500 mt-0.5">Manage teaching staff, academic designations, and assigned courses</p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-brand-600/20 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Faculty</span>
        </button>
      </div>

      <DataTable
        columns={columns}
        data={facultyList}
        loading={loading}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Search faculty by name, ID, email..."
      />

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={isEditMode ? `Edit Faculty: ${selectedFaculty?.name}` : 'Add Faculty Member'}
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
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Full Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                placeholder="Dr. Robert Vance"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Phone</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Date of Birth (DOB)</label>
              <input
                type="date"
                value={formData.dob}
                onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Department</label>
              <select
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Designation</label>
              <select
                value={formData.designation}
                onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="Professor">Professor</option>
                <option value="Associate Professor">Associate Professor</option>
                <option value="Assistant Professor">Assistant Professor</option>
                <option value="Head of Department">Head of Department</option>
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
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Experience (Years)</label>
              <input
                type="number"
                min="0"
                max="60"
                value={formData.experienceYears}
                onChange={(e) => setFormData({ ...formData, experienceYears: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Assign Courses / Subjects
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
                <span className="text-xs text-slate-400 col-span-2 py-2 text-center">No subjects available</span>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-slate-500 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={formLoading}
              className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-600/20"
            >
              {formLoading ? 'Saving...' : isEditMode ? 'Update Faculty' : 'Save Faculty'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default FacultyManagement;
