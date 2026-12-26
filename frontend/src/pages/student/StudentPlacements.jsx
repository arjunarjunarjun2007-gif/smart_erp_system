import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Briefcase, Building2, CheckCircle2, Globe, MapPin, Bell, BookOpen, Bot, Calendar, Sparkles
} from 'lucide-react';
import PlacementReadinessWidget from '../../components/PlacementReadinessWidget';
import { placementAPI, companyAPI, notificationAPI } from '../../services/api';

const PREP_RESOURCES = [
  {
    title: 'Aptitude & Quantitative Mastery',
    category: 'Round 1 Written Test',
    topics: ['Time, Speed & Distance', 'Probability & Permutations', 'Data Interpretation', 'Logical Syllogisms'],
    tip: 'Complete two 30-minute timed aptitude sets every morning targeting ≥85% accuracy.',
  },
  {
    title: 'DSA & Coding Interview Track',
    category: 'Technical Round',
    topics: ['Arrays, Hashing & Two Pointers', 'Trees, Graphs & BFS/DFS', 'Dynamic Programming', 'SQL Joins & Indexing'],
    tip: 'Write clean modular code first, state time/space complexity clearly, and walk through edge cases.',
  },
  {
    title: 'Core CS & System Foundations',
    category: 'Concept Evaluation',
    topics: ['OOP Polymorphism & Solid', 'DBMS Normalization & ACID', 'OS Deadlocks & Scheduling', 'HTTP / TCP / DNS'],
    tip: 'Connect every project on your resume back to DBMS schema and API architecture choices.',
  },
  {
    title: 'ATS Resume & HR Readiness',
    category: 'Final Selection',
    topics: ['1-Page Clean ATS Layout', 'Quantified Project Impact', 'STAR Behavioral Answers', 'Mock Interview Review'],
    tip: 'Keep resume bullet points action-driven with measurable latency, scale, or accuracy outcomes.',
  },
];

const StudentPlacements = () => {
  const { user } = useAuth();
  const student = user?.studentProfile || {};
  const [drives, setDrives] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [myApplications, setMyApplications] = useState([]);
  const [activeTab, setActiveTab] = useState('drives');
  const [loading, setLoading] = useState(true);
  const [applyingId, setApplyingId] = useState(null);
  const [applyingAll, setApplyingAll] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const fetchPlacements = async () => {
    setLoading(true);
    try {
      const [dRes, aRes, cRes, nRes] = await Promise.all([
        placementAPI.getDrives(),
        placementAPI.getMyApplications(),
        companyAPI.getAll().catch(() => ({ data: { success: false } })),
        notificationAPI.getAll({ category: 'placement' }).catch(() => ({ data: { success: false } })),
      ]);
      if (dRes.data.success) setDrives(dRes.data.data || []);
      if (aRes.data.success) setMyApplications(aRes.data.data || []);
      if (cRes.data?.success) setCompanies(cRes.data.data || []);
      if (nRes.data?.success) {
        const list = (nRes.data.data || []).filter((n) => n.category === 'placement' || /placement|drive|company|recruit/i.test(n.title));
        setAnnouncements(list);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlacements();
  }, []);

  const handleApply = async (payload) => {
    const key = typeof payload === 'string' ? payload : (payload.driveId || payload.companyId);
    setApplyingId(key);
    setFeedbackMsg('');
    try {
      const res = await placementAPI.apply(payload);
      if (res.data.success) {
        setFeedbackMsg(res.data.message);
        fetchPlacements();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to apply.');
    } finally {
      setApplyingId(null);
    }
  };

  const handleApplyAll = async () => {
    setApplyingAll(true);
    setFeedbackMsg('');
    try {
      const res = await placementAPI.applyAll();
      if (res.data.success) {
        setFeedbackMsg(res.data.message);
        fetchPlacements();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to apply to all companies.');
    } finally {
      setApplyingAll(false);
    }
  };

  const appliedDriveIds = myApplications.map((a) => a.drive?._id || a.drive);
  const appliedCompanyIds = myApplications.map((a) => a.drive?.company?._id || a.drive?.company).filter(Boolean);
  const stuCgpa = Number(student.academicProfile?.cgpa || 0);
  const stuArrears = Number(student.academicProfile?.arrears || 0);
  const stuAtt = Number(student.academicProfile?.overallAttendance || 0);
  const stuDeptId = typeof student.department === 'object' ? student.department?._id : student.department;

  const checkEligibility = (drive) => {
    const c = drive.eligibilityCriteria || {};
    const cgpaOk = stuCgpa >= Number(c.minCgpa || 0);
    const arrearsOk = stuArrears <= Number(c.maxArrears ?? 99);
    const attOk = stuAtt >= Number(c.minAttendance || 0);
    const allowedDepts = (c.allowedDepartments || []).map((d) => (typeof d === 'object' ? d._id : d));
    const deptOk = allowedDepts.length === 0 || !stuDeptId || allowedDepts.includes(stuDeptId);
    return { eligible: cgpaOk && arrearsOk && attOk && deptOk, cgpaOk, arrearsOk, attOk, deptOk };
  };

  return (
    <div className="space-y-8 animate-fade-in max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Campus Placement & Career Hub</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Recruitment drives, eligibility criteria checks, company profiles, placement circulars & preparation resources
          </p>
        </div>

        <div className="flex flex-wrap bg-slate-100 p-1 rounded-2xl text-xs font-bold">
          {[
            { id: 'drives', label: `Drives (${drives.length})` },
            { id: 'companies', label: `Companies (${companies.length})` },
            { id: 'announcements', label: `Notices (${announcements.length})` },
            { id: 'resources', label: 'Prep Resources' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl transition-all ${
                activeTab === tab.id ? 'bg-white text-brand-700 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {feedbackMsg && (
        <div className="p-4 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-14">
          <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : activeTab === 'companies' ? (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-3xl p-5 border border-slate-100 shadow-sm">
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Partner Recruiting Companies ({companies.length})</h3>
              <p className="text-xs text-slate-500">Students can apply directly to any partner company or apply to all open companies in one click</p>
            </div>
            <button
              type="button"
              onClick={handleApplyAll}
              disabled={applyingAll || companies.length === 0}
              className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-sm transition-all self-start sm:self-auto"
            >
              {applyingAll ? 'Applying to All Companies...' : 'Apply to All Companies'}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {companies.map((comp) => {
              const compDrive = drives.find((d) => (d.company?._id || d.company) === comp._id);
              const hasAppliedCompany = appliedCompanyIds.includes(comp._id) || (compDrive && appliedDriveIds.includes(compDrive._id));
              return (
                <div key={comp._id} className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700">
                        {comp.tier || 'Recruiter'}
                      </span>
                      <Building2 className="w-4 h-4 text-brand-600" />
                    </div>
                    <h3 className="font-extrabold text-slate-900 text-base">{comp.name}</h3>
                    <p className="text-xs font-semibold text-brand-600 mt-0.5">{comp.industry}</p>
                    <p className="text-xs text-slate-500 mt-2 leading-relaxed">{comp.description || 'Leading campus recruiting partner.'}</p>
                    {compDrive && (
                      <div className="mt-3 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px] flex items-center justify-between">
                        <span className="font-semibold text-slate-700">{compDrive.jobRole}</span>
                        <span className="font-extrabold text-emerald-600">{compDrive.salaryPackage} LPA</span>
                      </div>
                    )}
                  </div>
                  <div className="space-y-3 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {comp.location || 'India'}</span>
                      {comp.website && (
                        <a href={comp.website} target="_blank" rel="noreferrer" className="text-brand-600 font-bold hover:underline flex items-center gap-1">
                          <Globe className="w-3.5 h-3.5" /> Website
                        </a>
                      )}
                    </div>
                    {hasAppliedCompany ? (
                      <button disabled className="w-full py-2.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold">
                        Applied ✓
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleApply(compDrive ? { driveId: compDrive._id } : { companyId: comp._id })}
                        disabled={applyingId === comp._id || (compDrive && applyingId === compDrive._id)}
                        className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
                      >
                        {(applyingId === comp._id || (compDrive && applyingId === compDrive._id)) ? 'Submitting...' : 'Apply to Company'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {companies.length === 0 && (
              <div className="col-span-full bg-white rounded-3xl p-10 text-center text-xs text-slate-400">No company profiles listed yet.</div>
            )}
          </div>
        </div>
      ) : activeTab === 'announcements' ? (
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
          <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
            <Bell className="w-5 h-5 text-brand-600" /> Placement Cell Announcements & Circulars
          </h3>
          {announcements.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">No placement announcements posted yet.</p>
          ) : (
            <div className="space-y-3">
              {announcements.map((a) => (
                <div key={a._id} className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="font-bold text-sm text-slate-900">{a.title}</h4>
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> {new Date(a.announcementDate || a.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 whitespace-pre-wrap">{a.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : activeTab === 'resources' ? (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-indigo-900 to-brand-900 rounded-3xl p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-extrabold text-base flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-300" /> AI Placement Readiness Coach
              </h3>
              <p className="text-xs text-indigo-100 mt-1">
                Ask the AI Assistant for customized interview prep, aptitude plans, or skill roadmaps based on your CGPA & profile.
              </p>
            </div>
            <Link
              to="/student/chatbot"
              className="px-4 py-2.5 bg-white text-indigo-950 rounded-xl text-xs font-extrabold flex items-center gap-1.5 self-start sm:self-auto"
            >
              <Bot className="w-4 h-4" /> Ask AI Career Mentor
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {PREP_RESOURCES.map((res, idx) => (
              <div key={idx} className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 text-[10px] font-bold">{res.category}</span>
                  <BookOpen className="w-4 h-4 text-brand-600" />
                </div>
                <h4 className="font-extrabold text-slate-900 text-base">{res.title}</h4>
                <div className="flex flex-wrap gap-1.5">
                  {res.topics.map((t, i) => (
                    <span key={i} className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-semibold text-slate-700">
                      {t}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">{res.tip}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* AI Placement Readiness Widget */}
          <PlacementReadinessWidget studentId={student._id} />

          {/* My Submitted Applications */}
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
            <h3 className="font-extrabold text-slate-900 text-base">My Submitted Applications ({myApplications.length})</h3>

            {myApplications.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">You have not applied for any placement drives yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {myApplications.map((app) => (
                  <div key={app._id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{app.drive?.company?.name || 'Recruiter'}</h4>
                      <p className="text-slate-500">{app.drive?.jobRole} • Package: {app.drive?.salaryPackage} LPA</p>
                      {app.interviewFeedback && <p className="text-[11px] text-brand-600 mt-0.5">Note: {app.interviewFeedback}</p>}
                    </div>
                    <div className="text-right">
                      <span className={`px-3 py-1 rounded-full font-bold text-xs ${
                        app.status === 'Selected' ? 'bg-emerald-100 text-emerald-700' :
                        app.status === 'Rejected' ? 'bg-rose-100 text-rose-700' :
                        'bg-brand-50 text-brand-700'
                      }`}>
                        {app.status}
                      </span>
                      <span className="block text-[10px] text-slate-400 mt-1">Applied: {new Date(app.appliedDate).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Active & Historical On-Campus Drives */}
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">On-Campus Recruitment Drives & All-Company Applications</h3>
                <p className="text-xs text-slate-500">All students can apply to every active recruiting company with eligibility comparison shown</p>
              </div>
              <button
                type="button"
                onClick={handleApplyAll}
                disabled={applyingAll || drives.length === 0}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-sm transition-all self-start sm:self-auto"
              >
                {applyingAll ? 'Applying to All...' : 'Apply to All Companies'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {drives.map((d) => {
                const hasApplied = appliedDriveIds.includes(d._id);
                const elig = checkEligibility(d);
                const isClosed = d.status === 'Cancelled';

                return (
                  <div
                    key={d._id}
                    className="p-5 rounded-2xl bg-slate-50 border border-slate-100 hover:border-brand-200 transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                          {d.status} • {d.company?.tier || 'Tier 1'}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${elig.eligible ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                          {elig.eligible ? 'Eligible' : 'Not Eligible'}
                        </span>
                      </div>

                      <h4 className="font-bold text-slate-900 text-base mb-0.5">{d.company?.name}</h4>
                      <p className="text-xs text-slate-500 mb-3">{d.jobRole}</p>

                      <div className="space-y-1 text-xs text-slate-600 py-2 border-t border-slate-200/60">
                        <div className="flex items-center justify-between">
                          <span>Package:</span>
                          <strong className="text-emerald-600 font-extrabold text-sm">{d.salaryPackage} LPA</strong>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Min CGPA:</span>
                          <span className={elig.cgpaOk ? 'text-emerald-700 font-semibold' : 'text-rose-600 font-bold'}>
                            {d.eligibilityCriteria?.minCgpa || 0} (Yours: {stuCgpa.toFixed(2)})
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Max Arrears / Min Att:</span>
                          <span>{d.eligibilityCriteria?.maxArrears ?? 0} Arrears / {d.eligibilityCriteria?.minAttendance ?? 75}%</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Deadline:</span>
                          <span>{new Date(d.applicationDeadline || d.driveDate).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Company Visit:</span>
                          <span className="font-semibold text-slate-800">
                            {new Date(d.visitDate || d.driveDate).toLocaleDateString()} ({d.reportingTime || '09:30 AM'})
                          </span>
                        </div>
                        {d.venue && (
                          <div className="text-[11px] text-slate-500 pt-1">
                            Venue: <span className="text-slate-700 font-medium">{d.visitType || 'On-Campus'} • {d.venue}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-200/60">
                      {hasApplied ? (
                        <button disabled className="w-full py-2.5 bg-slate-200 text-slate-600 rounded-xl text-xs font-bold">
                          Already Applied
                        </button>
                      ) : isClosed ? (
                        <button disabled className="w-full py-2.5 bg-slate-200 text-slate-500 rounded-xl text-xs font-bold">
                          Drive {d.status}
                        </button>
                      ) : (
                        <button
                          onClick={() => handleApply(d._id)}
                          disabled={applyingId === d._id}
                          className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
                        >
                          {applyingId === d._id ? 'Submitting Application...' : (elig.eligible ? '1-Click Apply' : 'Apply (Open to All)')}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default StudentPlacements;
