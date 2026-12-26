import React, { useState, useEffect } from 'react';
import { Building2, Plus, Edit2, Trash2, UserPlus, Users, GraduationCap, Search } from 'lucide-react';
import Modal from '../../components/Modal';
import { departmentAPI, facultyAPI, studentAPI } from '../../services/api';

const DepartmentManagement = () => {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [selectedDept, setSelectedDept] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    description: '',
    totalIntake: 120,
    establishedYear: 2005,
  });

  // Assign Students & Faculty Modal
  const [assignModalDept, setAssignModalDept] = useState(null);
  const [allFaculty, setAllFaculty] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [assignHodId, setAssignHodId] = useState('');
  const [selectedFacultyIds, setSelectedFacultyIds] = useState([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [memberSearch, setMemberSearch] = useState('');
  const [assignSaving, setAssignSaving] = useState(false);

  const fetchDepartments = async () => {
    setLoading(true);
    try {
      const res = await departmentAPI.getAll();
      if (res.data.success) {
        setDepartments(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  const handleOpenAdd = () => {
    setIsEdit(false);
    setFormData({ code: '', name: '', description: '', totalIntake: 120, establishedYear: 2005 });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (dept) => {
    setIsEdit(true);
    setSelectedDept(dept);
    setFormData({
      code: dept.code,
      name: dept.name,
      description: dept.description || '',
      totalIntake: dept.totalIntake || 120,
      establishedYear: dept.establishedYear || 2005,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (isEdit) {
        await departmentAPI.update(selectedDept._id, formData);
        setFeedback(`Department "${formData.name}" updated successfully.`);
      } else {
        await departmentAPI.create(formData);
        setFeedback(`Department "${formData.name}" created successfully.`);
      }
      setIsModalOpen(false);
      fetchDepartments();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save department');
    }
  };

  const handleDelete = async (dept) => {
    if (!window.confirm(`Delete department "${dept.name} (${dept.code})"?`)) return;
    try {
      await departmentAPI.delete(dept._id);
      setFeedback(`Department "${dept.name}" deleted.`);
      fetchDepartments();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete department');
    }
  };

  const handleOpenAssign = async (dept) => {
    setAssignModalDept(dept);
    setAssignHodId(dept.hod?._id || dept.hod || '');
    setMemberSearch('');
    try {
      const [fRes, sRes] = await Promise.all([
        facultyAPI.getAll({ limit: 150 }),
        studentAPI.getAll({ limit: 150 }),
      ]);
      const facList = fRes.data?.data || [];
      const stuList = sRes.data?.data || [];
      setAllFaculty(facList);
      setAllStudents(stuList);
      setSelectedFacultyIds(
        facList.filter((f) => (f.department?._id || f.department) === dept._id).map((f) => f._id)
      );
      setSelectedStudentIds(
        stuList.filter((s) => (s.department?._id || s.department) === dept._id).map((s) => s._id)
      );
    } catch (err) {
      console.error('Failed to load members:', err);
    }
  };

  const toggleSelection = (list, setList, id) => {
    setList((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignModalDept) return;
    setAssignSaving(true);
    try {
      const res = await departmentAPI.assignMembers(assignModalDept._id, {
        hodId: assignHodId || undefined,
        facultyIds: selectedFacultyIds,
        studentIds: selectedStudentIds,
      });
      setFeedback(res.data?.message || 'Department members assigned.');
      setAssignModalDept(null);
      fetchDepartments();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to assign members');
    } finally {
      setAssignSaving(false);
    }
  };

  const q = memberSearch.toLowerCase();

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Academic Departments</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Create, edit, delete engineering departments and assign HOD, faculty, and students
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-brand-600/20 transition-all self-start sm:self-auto min-h-[40px]"
        >
          <Plus className="w-4 h-4" />
          <span>Add Department</span>
        </button>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback('')} className="hover:underline">Dismiss</button>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {departments.map((dept) => (
            <div
              key={dept._id}
              className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="px-3 py-1 bg-brand-50 text-brand-700 font-black rounded-xl text-xs">
                    {dept.code}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenAssign(dept)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[11px] font-bold"
                      title="Assign Students & Faculty"
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Assign
                    </button>
                    <button
                      onClick={() => handleOpenEdit(dept)}
                      className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg"
                      title="Edit Department"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(dept)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                      title="Delete Department"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="font-extrabold text-slate-900 text-base mb-1">{dept.name}</h3>
                <p className="text-xs text-slate-500 line-clamp-2 mb-4 leading-relaxed">
                  {dept.description || 'Specialized engineering department offering undergraduate and postgraduate programs.'}
                </p>

                <div className="grid grid-cols-3 gap-2 py-3 bg-slate-50 rounded-2xl border border-slate-100 text-center text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 font-semibold block">Students</span>
                    <strong className="text-slate-800 font-extrabold text-sm">{dept.studentCount || 0}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-semibold block">Faculty</span>
                    <strong className="text-slate-800 font-extrabold text-sm">{dept.facultyCount || 0}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-semibold block">Courses</span>
                    <strong className="text-slate-800 font-extrabold text-sm">{dept.courseCount || 1}</strong>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>HOD: <strong className="text-slate-800 font-semibold">{dept.hod?.name || 'Unassigned'}</strong></span>
                <span>Est. {dept.establishedYear || 2002}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Department Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={isEdit ? `Edit Department: ${selectedDept?.name}` : 'Add Academic Department'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Department Code</label>
              <input
                type="text"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                required
                placeholder="e.g. AI-DS"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Established Year</label>
              <input
                type="number"
                value={formData.establishedYear}
                onChange={(e) => setFormData({ ...formData, establishedYear: Number(e.target.value) })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Department Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              placeholder="e.g. Artificial Intelligence & Data Science"
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Description</label>
            <textarea
              rows="2"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Annual Intake</label>
            <input
              type="number"
              value={formData.totalIntake}
              onChange={(e) => setFormData({ ...formData, totalIntake: Number(e.target.value) })}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-slate-500 text-xs font-semibold">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md">
              Save Department
            </button>
          </div>
        </form>
      </Modal>

      {/* Assign HOD, Faculty & Students Modal */}
      <Modal
        isOpen={!!assignModalDept}
        onClose={() => setAssignModalDept(null)}
        title={assignModalDept ? `Assign Faculty & Students — ${assignModalDept.name} (${assignModalDept.code})` : 'Assign Members'}
        size="lg"
      >
        <form onSubmit={handleAssignSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Assign Head of Department (HOD)</label>
            <select
              value={assignHodId}
              onChange={(e) => setAssignHodId(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            >
              <option value="">Keep Current / Select HOD</option>
              {allFaculty.map((f) => (
                <option key={f._id} value={f._id}>{f.name} ({f.designation})</option>
              ))}
            </select>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              placeholder="Search faculty or students by name / ID..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-slate-200 rounded-2xl p-3 space-y-2">
              <div className="flex items-center justify-between font-bold text-slate-800">
                <span className="flex items-center gap-1.5"><GraduationCap className="w-4 h-4 text-indigo-600" /> Faculty ({selectedFacultyIds.length})</span>
              </div>
              <div className="max-h-52 overflow-y-auto space-y-1.5">
                {allFaculty
                  .filter((f) => !q || f.name?.toLowerCase().includes(q) || f.facultyId?.toLowerCase().includes(q))
                  .map((f) => (
                    <label key={f._id} className="flex items-center gap-2 p-2 rounded-xl hover:bg-slate-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedFacultyIds.includes(f._id)}
                        onChange={() => toggleSelection(selectedFacultyIds, setSelectedFacultyIds, f._id)}
                        className="rounded text-brand-600"
                      />
                      <div className="min-w-0">
                        <span className="font-bold text-slate-900 block truncate">{f.name}</span>
                        <span className="text-[10px] text-slate-400">{f.facultyId} • {f.department?.code || 'Unassigned'}</span>
                      </div>
                    </label>
                  ))}
              </div>
            </div>

            <div className="border border-slate-200 rounded-2xl p-3 space-y-2">
              <div className="flex items-center justify-between font-bold text-slate-800">
                <span className="flex items-center gap-1.5"><Users className="w-4 h-4 text-emerald-600" /> Students ({selectedStudentIds.length})</span>
              </div>
              <div className="max-h-52 overflow-y-auto space-y-1.5">
                {allStudents
                  .filter((s) => !q || s.name?.toLowerCase().includes(q) || s.studentId?.toLowerCase().includes(q))
                  .map((s) => (
                    <label key={s._id} className="flex items-center gap-2 p-2 rounded-xl hover:bg-slate-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedStudentIds.includes(s._id)}
                        onChange={() => toggleSelection(selectedStudentIds, setSelectedStudentIds, s._id)}
                        className="rounded text-brand-600"
                      />
                      <div className="min-w-0">
                        <span className="font-bold text-slate-900 block truncate">{s.name}</span>
                        <span className="text-[10px] text-slate-400">{s.studentId} • {s.department?.code || 'Dept'} Sem {s.semester}-{s.section}</span>
                      </div>
                    </label>
                  ))}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button type="button" onClick={() => setAssignModalDept(null)} className="px-4 py-2 text-slate-500 font-semibold">
              Cancel
            </button>
            <button
              type="submit"
              disabled={assignSaving}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold rounded-xl shadow-md"
            >
              {assignSaving ? 'Assigning...' : 'Confirm Assignment'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default DepartmentManagement;
