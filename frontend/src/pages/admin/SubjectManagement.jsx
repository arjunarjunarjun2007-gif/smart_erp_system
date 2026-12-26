import React, { useState, useEffect } from 'react';
import { BookOpen, Plus, Edit2, Trash2, Layers, Award } from 'lucide-react';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import { subjectAPI, departmentAPI, facultyAPI } from '../../services/api';

const SubjectManagement = () => {
  const [subjects, setSubjects] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    department: '',
    semester: 5,
    credits: 3,
    type: 'Theory',
    faculty: ''
  });

  const fetchSubjects = async () => {
    setLoading(true);
    try {
      const res = await subjectAPI.getAll({ search: searchTerm, department: selectedDept, semester: selectedSemester });
      if (res.data.success) {
        setSubjects(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchFilters = async () => {
    try {
      const [deptRes, facRes] = await Promise.all([departmentAPI.getAll(), facultyAPI.getAll()]);
      if (deptRes.data.success) setDepartments(deptRes.data.data);
      if (facRes.data.success) setFaculty(facRes.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchFilters();
  }, []);

  useEffect(() => {
    fetchSubjects();
  }, [searchTerm, selectedDept, selectedSemester]);

  const handleOpenAdd = () => {
    setIsEdit(false);
    setFormData({
      code: `CS${Math.floor(500 + Math.random() * 90)}`,
      name: '',
      department: departments[0]?._id || '',
      semester: 5,
      credits: 3,
      type: 'Theory',
      faculty: ''
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (sub) => {
    setIsEdit(true);
    setSelectedSubject(sub);
    setFormData({
      code: sub.code,
      name: sub.name,
      department: sub.department?._id || sub.department,
      semester: sub.semester,
      credits: sub.credits,
      type: sub.type,
      faculty: sub.faculty?._id || ''
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (isEdit) {
        await subjectAPI.update(selectedSubject._id, formData);
      } else {
        await subjectAPI.create(formData);
      }
      setIsModalOpen(false);
      fetchSubjects();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save subject');
    }
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Delete subject "${name}"?`)) {
      try {
        await subjectAPI.delete(id);
        fetchSubjects();
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to delete subject');
      }
    }
  };

  const columns = [
    {
      header: 'Subject & Code',
      render: (row) => (
        <div>
          <h4 className="font-bold text-slate-900">{row.name}</h4>
          <span className="font-mono text-[11px] font-bold text-brand-600">{row.code}</span>
        </div>
      )
    },
    {
      header: 'Department & Semester',
      render: (row) => (
        <div>
          <span className="font-semibold text-slate-800">{row.department?.name}</span>
          <span className="block text-[11px] text-slate-400">Semester {row.semester}</span>
        </div>
      )
    },
    {
      header: 'Credits & Type',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <span className="px-2 py-0.5 bg-slate-100 font-extrabold text-slate-800 rounded text-xs">
            {row.credits} Credits
          </span>
          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${row.type === 'Practical' ? 'bg-indigo-100 text-indigo-700' : 'bg-emerald-100 text-emerald-700'}`}>
            {row.type}
          </span>
        </div>
      )
    },
    {
      header: 'Assigned Faculty',
      render: (row) => (
        <span className="text-xs text-slate-700 font-medium">
          {row.faculty?.name || 'Unassigned'}
        </span>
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
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Curriculum & Subject Catalog</h1>
          <p className="text-xs text-slate-500 mt-0.5">Manage credit hours, theoretical and practical course mappings</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-brand-600/20 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Subject</span>
        </button>
      </div>

      <DataTable
        columns={columns}
        data={subjects}
        loading={loading}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Search subjects by name or code..."
      />

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={isEdit ? `Edit Subject: ${selectedSubject?.name}` : 'Add Course Subject'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Subject Code</label>
              <input
                type="text"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Subject Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                placeholder="e.g. Distributed Cloud Computing"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Department</label>
              <select
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Semester</label>
              <select
                value={formData.semester}
                onChange={(e) => setFormData({ ...formData, semester: Number(e.target.value) })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>Semester {s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Credits</label>
              <input
                type="number"
                min="1"
                max="6"
                value={formData.credits}
                onChange={(e) => setFormData({ ...formData, credits: Number(e.target.value) })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Subject Type</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="Theory">Theory</option>
                <option value="Practical">Practical</option>
                <option value="Elective">Elective</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Assign Faculty</label>
              <select
                value={formData.faculty}
                onChange={(e) => setFormData({ ...formData, faculty: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="">Unassigned</option>
                {faculty.map((f) => (
                  <option key={f._id} value={f._id}>{f.name} ({f.department?.name})</option>
                ))}
              </select>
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
              className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-600/20"
            >
              Save Subject
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default SubjectManagement;
