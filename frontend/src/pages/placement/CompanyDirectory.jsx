import React, { useState, useEffect } from 'react';
import { Building2, Plus, Edit2, Trash2, Globe, MapPin, Search, Users, Briefcase } from 'lucide-react';
import Modal from '../../components/Modal';
import { companyAPI, placementAPI } from '../../services/api';

const CompanyDirectory = () => {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [detailCompany, setDetailCompany] = useState(null);
  const [companyDrives, setCompanyDrives] = useState([]);
  const [companyPlaced, setCompanyPlaced] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    industry: 'Software & SaaS',
    location: 'Bengaluru / Hyderabad',
    tier: 'Tier 1 (Dream)',
    website: 'https://',
    description: ''
  });

  const fetchCompanies = async () => {
    setLoading(true);
    try {
      const res = await companyAPI.getAll({ search: searchTerm });
      if (res.data.success) {
        setCompanies(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, [searchTerm]);

  const handleOpenAdd = () => {
    setIsEdit(false);
    setFormData({
      name: '',
      industry: 'Software & SaaS',
      location: 'Bengaluru / Hyderabad',
      tier: 'Tier 1 (Dream)',
      website: 'https://',
      description: 'Global technological innovator.'
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (comp) => {
    setIsEdit(true);
    setSelectedCompany(comp);
    setFormData({
      name: comp.name,
      industry: comp.industry,
      location: comp.location,
      tier: comp.tier,
      website: comp.website,
      description: comp.description
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (isEdit) {
        await companyAPI.update(selectedCompany._id, formData);
      } else {
        await companyAPI.create(formData);
      }
      setIsModalOpen(false);
      fetchCompanies();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save company');
    }
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Delete company "${name}"?`)) {
      try {
        await companyAPI.delete(id);
        fetchCompanies();
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to delete');
      }
    }
  };

  const handleOpenDetails = async (comp) => {
    setDetailCompany(comp);
    setDetailLoading(true);
    try {
      const [dRes, rRes] = await Promise.all([
        placementAPI.getDrives(),
        placementAPI.getRecords({ company: comp._id }),
      ]);
      if (dRes.data?.success) {
        setCompanyDrives((dRes.data.data || []).filter((d) => (d.company?._id || d.company) === comp._id));
      }
      if (rRes.data?.success) {
        setCompanyPlaced(rRes.data.data || []);
      }
    } catch (err) {
      console.error('Failed to load company recruitment details:', err);
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Corporate Recruiter Directory</h1>
          <p className="text-xs text-slate-500 mt-0.5">Manage recruiting partners, Tier classifications, and industry relationships</p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-brand-600/20 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Company</span>
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {companies.map((comp) => (
            <div
              key={comp._id}
              className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    comp.tier?.includes('Tier 1') ? 'bg-purple-100 text-purple-700' :
                    comp.tier?.includes('Tier 2') ? 'bg-indigo-100 text-indigo-700' :
                    'bg-slate-100 text-slate-700'
                  }`}>
                    {comp.tier || 'Tier 1'}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEdit(comp)}
                      className="p-1 text-slate-400 hover:text-blue-600 rounded-lg"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(comp._id, comp.name)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="font-extrabold text-slate-900 text-base mb-1">{comp.name}</h3>
                <span className="text-xs text-brand-600 font-semibold block mb-2">{comp.industry}</span>
                <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{comp.description}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {comp.location?.split('/')[0]}</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleOpenDetails(comp)}
                    className="text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1"
                  >
                    <Users className="w-3.5 h-3.5" /> Recruitment & Placed
                  </button>
                  {comp.website && (
                    <a href={comp.website} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline flex items-center gap-1">
                      <Globe className="w-3 h-3" />
                      <span>Careers</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Company Recruitment & Placed Students Modal */}
      <Modal
        isOpen={!!detailCompany}
        onClose={() => setDetailCompany(null)}
        title={detailCompany ? `${detailCompany.name} — Recruitment & Placed Scholars` : 'Company Details'}
        size="lg"
      >
        {detailLoading ? (
          <div className="flex justify-center py-10">
            <div className="w-7 h-7 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="space-y-5 text-xs">
            <div>
              <h4 className="font-extrabold text-slate-800 mb-2 flex items-center gap-1.5">
                <Briefcase className="w-4 h-4 text-brand-600" /> Campus Recruitment Drives ({companyDrives.length})
              </h4>
              {companyDrives.length === 0 ? (
                <p className="text-slate-400">No drives hosted by this company yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {companyDrives.map((d) => (
                    <div key={d._id} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center justify-between font-bold text-slate-900">
                        <span>{d.jobRole}</span>
                        <span className="text-emerald-600">{d.salaryPackage} LPA</span>
                      </div>
                      <p className="text-slate-500 mt-1">
                        Status: <strong>{d.status}</strong> • Min CGPA: {d.eligibilityCriteria?.minCgpa} • {new Date(d.driveDate).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="font-extrabold text-slate-800 mb-2 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-emerald-600" /> Student Placement Records ({companyPlaced.length})
              </h4>
              {companyPlaced.length === 0 ? (
                <p className="text-slate-400">No candidate records logged for this recruiter yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
                  {companyPlaced.map((rec) => (
                    <div key={rec._id} className="p-3 flex items-center justify-between bg-white">
                      <div>
                        <span className="font-bold text-slate-900">{rec.studentName || rec.student?.name}</span>
                        <span className="block text-[11px] text-slate-500">
                          {rec.studentId || rec.student?.studentId} • {rec.departmentName || rec.departmentCode || rec.student?.departmentCode} • CGPA {Number(rec.cgpa ?? rec.student?.cgpa ?? 0).toFixed(2)}
                        </span>
                        <span className="block text-[11px] text-brand-600 font-semibold">
                          Role: {rec.jobRole || rec.drive?.jobRole || '—'}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${rec.status === 'Selected' ? 'bg-emerald-100 text-emerald-700' : 'bg-brand-50 text-brand-700'}`}>
                          {rec.status}
                        </span>
                        <span className="block text-[11px] font-extrabold text-emerald-600 mt-0.5">
                          {Number(rec.packageLpa ?? rec.drive?.salaryPackage ?? 0)} LPA
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={isEdit ? `Edit Company: ${selectedCompany?.name}` : 'Add Recruiting Company'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Company Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Industry</label>
              <select
                value={formData.industry}
                onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="Software & SaaS">Software & SaaS</option>
                <option value="Information Technology">Information Technology</option>
                <option value="Core Engineering">Core Engineering</option>
                <option value="Finance & FinTech">Finance & FinTech</option>
                <option value="Healthcare & Biotech">Healthcare & Biotech</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Tier Category</label>
              <select
                value={formData.tier}
                onChange={(e) => setFormData({ ...formData, tier: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="Tier 1 (Dream)">Tier 1 (Dream)</option>
                <option value="Tier 2 (Super Dream)">Tier 2 (Super Dream)</option>
                <option value="Tier 3 (Mass/Core)">Tier 3 (Mass/Core)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Job Location</label>
            <input
              type="text"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Company Description</label>
            <textarea
              rows="3"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            ></textarea>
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
              className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md"
            >
              Save Company
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default CompanyDirectory;
