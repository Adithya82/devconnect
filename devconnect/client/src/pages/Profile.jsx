import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { User, Github, Linkedin, Briefcase, GraduationCap, Upload, Loader2, Link as LinkIcon, Edit3, Settings } from 'lucide-react';
import api from '../services/api.js';
import { updateUserProfilePicture } from '../redux/slices/authSlice.js';

const Profile = () => {
  const { userId } = useParams();
  const dispatch = useDispatch();
  const currentUser = useSelector((state) => state.auth.user);
  const isOwnProfile = currentUser?.id === userId;

  const [developer, setDeveloper] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('about'); // 'about' or 'edit'

  const [avatarLoading, setAvatarLoading] = useState(false);
  const [resumeLoading, setResumeLoading] = useState(false);

  const { register, handleSubmit, reset } = useForm();

  const [experiencesList, setExperiencesList] = useState([]);
  const [educationList, setEducationList] = useState([]);

  // Temporary input state for add forms
  const [newExp, setNewExp] = useState({ title: '', company: '', startDate: '', endDate: '', current: false, description: '' });
  const [newEdu, setNewEdu] = useState({ degree: '', fieldOfStudy: '', school: '', endYear: '' });

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/users/${userId}`);
      const devData = res.data.data;
      setDeveloper(devData);
      
      reset({
        name: devData.name,
        bio: devData.bio,
        githubProfile: devData.githubProfile,
        skillsText: devData.skills?.map(s => s.name).join(', ') || ''
      });
      
      setExperiencesList(devData.experience || []);
      setEducationList(devData.education || []);
    } catch (err) {
      console.error('Error fetching profile details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [userId]);

  // Upload Profile Avatar picture
  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setAvatarLoading(true);
    const formData = new FormData();
    formData.append('avatar', file);

    try {
      const res = await api.post('/users/me/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const newPicUrl = res.data.data.profilePicture;
      
      // Update local states & Redux store
      dispatch(updateUserProfilePicture(newPicUrl));
      setDeveloper(prev => ({ ...prev, profilePicture: newPicUrl }));
    } catch (err) {
      console.error('Avatar upload failed:', err);
      alert('Avatar upload failed.');
    } finally {
      setAvatarLoading(false);
    }
  };

  // Upload Resume document
  const handleResumeUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setResumeLoading(true);
    const formData = new FormData();
    formData.append('resume', file);

    try {
      const res = await api.post('/users/me/resume', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setDeveloper(prev => ({ ...prev, resumeUrl: res.data.data.resumeUrl }));
      alert('Resume uploaded successfully.');
    } catch (err) {
      console.error('Resume upload failed:', err);
      alert('Resume upload failed.');
    } finally {
      setResumeLoading(false);
    }
  };

  // Submit profile details changes
  const onSubmit = async (data) => {
    try {
      // 1. Update name, bio, githubProfile, experience, and education
      const profileData = {
        name: data.name,
        bio: data.bio,
        githubProfile: data.githubProfile,
        experience: experiencesList,
        education: educationList
      };
      
      await api.put('/users/me', profileData);

      // 2. Update skills list (resolves/saves on the backend automatically)
      const skillsArray = data.skillsText ? data.skillsText.split(',').map(s => s.trim()).filter(Boolean) : [];
      await api.put('/users/me/skills', { skills: skillsArray });

      alert('Profile updated successfully.');
      fetchProfile();
      setActiveTab('about');
    } catch (err) {
      console.error('Error updating profile settings:', err);
      alert('Failed to update profile.');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-24">
        <Loader2 className="w-10 h-10 text-sky-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Header Card */}
      <div className="bg-dark-card border border-dark-border p-6 rounded-2xl flex flex-col md:flex-row items-center gap-6 relative overflow-hidden">
        {/* Glowing backdrop circle */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-sky-500/5 rounded-full blur-xl pointer-events-none" />

        {/* Profile Picture & Image Editor */}
        <div className="relative group">
          <img
            src={developer?.profilePicture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150'}
            alt="avatar"
            className="w-24 h-24 rounded-full border-2 border-sky-400 object-cover shadow-lg"
          />
          {isOwnProfile && (
            <label className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100 transition-all duration-200">
              {avatarLoading ? (
                <Loader2 className="w-5 h-5 text-white animate-spin" />
              ) : (
                <Upload className="w-5 h-5 text-white" />
              )}
              <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} disabled={avatarLoading} />
            </label>
          )}
        </div>

        {/* Developer summary info */}
        <div className="flex-1 text-center md:text-left">
          <h2 className="text-2xl font-extrabold text-white">{developer?.name}</h2>
          <p className="text-sm text-sky-400 font-semibold mt-0.5">{developer?.role}</p>
          <p className="text-xs text-gray-400 mt-2 max-w-lg leading-relaxed">{developer?.bio || 'This developer has not added a bio yet.'}</p>
          
          {/* Social Links Row */}
          <div className="flex justify-center md:justify-start gap-4 mt-4 text-gray-400">
            {developer?.githubProfile && (
              <a href={developer.githubProfile} target="_blank" rel="noopener noreferrer" className="hover:text-white transition">
                <Github className="w-5 h-5" />
              </a>
            )}
            {developer?.socialLinks?.linkedin && (
              <a href={developer.socialLinks.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-white transition">
                <Linkedin className="w-5 h-5" />
              </a>
            )}
            {developer?.resumeUrl && (
              <a
                href={developer.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-sky-400 hover:text-sky-300 font-bold border border-sky-500/20 bg-sky-500/5 px-2.5 py-1 rounded-md transition"
              >
                View Resume
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Tabs Header bar */}
      <div className="flex border-b border-dark-border gap-6">
        <button
          onClick={() => setActiveTab('about')}
          className={`pb-3 text-sm font-semibold transition border-b-2 ${activeTab === 'about' ? 'border-sky-500 text-sky-400' : 'border-transparent text-gray-400 hover:text-white'}`}
        >
          About Developer
        </button>
        {isOwnProfile && (
          <button
            onClick={() => setActiveTab('edit')}
            className={`pb-3 text-sm font-semibold transition border-b-2 ${activeTab === 'edit' ? 'border-sky-500 text-sky-400' : 'border-transparent text-gray-400 hover:text-white'}`}
          >
            Edit Settings
          </button>
        )}
      </div>

      {/* Tab Panels content */}
      {activeTab === 'about' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Left panel: Skills tags */}
          <div className="md:col-span-1 bg-dark-card border border-dark-border p-6 rounded-2xl space-y-4 h-max">
            <h3 className="font-bold text-white text-base">Skills Stack</h3>
            <div className="flex flex-wrap gap-2">
              {developer?.skills?.length === 0 ? (
                <span className="text-xs text-gray-500">No skills added.</span>
              ) : (
                developer?.skills?.map((sk) => (
                  <span key={sk._id} className="text-xs bg-dark-border hover:bg-sky-500/10 hover:text-sky-400 text-gray-300 px-3 py-1.5 rounded-xl border border-dark-border hover:border-sky-500/30 transition duration-200">
                    {sk.name}
                  </span>
                ))
              )}
            </div>
          </div>

          {/* Right panel: Experience & Education */}
          <div className="md:col-span-2 space-y-6">
            
            {/* Experience */}
            <div className="bg-dark-card border border-dark-border p-6 rounded-2xl space-y-4">
              <div className="flex items-center gap-2 border-b border-dark-border pb-3">
                <Briefcase className="w-5 h-5 text-sky-400" />
                <h3 className="font-bold text-white text-base">Professional Experience</h3>
              </div>
              {developer?.experience?.length === 0 ? (
                <p className="text-xs text-gray-500">No professional history logged.</p>
              ) : (
                developer?.experience?.map((exp, idx) => (
                  <div key={idx} className="space-y-1">
                    <p className="text-sm font-bold text-white">{exp.title}</p>
                    <p className="text-xs text-gray-400">{exp.company} • {new Date(exp.startDate).getFullYear()} - {exp.current ? 'Present' : new Date(exp.endDate).getFullYear()}</p>
                    <p className="text-xs text-gray-500 leading-relaxed pt-1">{exp.description}</p>
                  </div>
                ))
              )}
            </div>

            {/* Education */}
            <div className="bg-dark-card border border-dark-border p-6 rounded-2xl space-y-4">
              <div className="flex items-center gap-2 border-b border-dark-border pb-3">
                <GraduationCap className="w-5 h-5 text-indigo-400" />
                <h3 className="font-bold text-white text-base">Education History</h3>
              </div>
              {developer?.education?.length === 0 ? (
                <p className="text-xs text-gray-500">No academic history logged.</p>
              ) : (
                developer?.education?.map((edu, idx) => (
                  <div key={idx} className="space-y-0.5">
                    <p className="text-sm font-bold text-white">{edu.degree} in {edu.fieldOfStudy}</p>
                    <p className="text-xs text-gray-400">{edu.school} • Class of {edu.endYear}</p>
                  </div>
                ))
              )}
            </div>

          </div>
        </div>
      ) : (
        /* Edit Settings Tab panel */
        <div className="bg-dark-card border border-dark-border p-6 rounded-2xl">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            
            {/* Base info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">Developer Name</label>
                <input
                  type="text"
                  className="w-full bg-[#0B0F19] border border-dark-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-sky-500 transition"
                  {...register('name')}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">Github Profile Link</label>
                <input
                  type="text"
                  placeholder="https://github.com/username"
                  className="w-full bg-[#0B0F19] border border-dark-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-sky-500 transition"
                  {...register('githubProfile')}
                />
              </div>
            </div>

            {/* Bio info */}
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Profile Bio</label>
              <textarea
                rows={3}
                placeholder="Talk about your coding background, skillsets, and goals..."
                className="w-full bg-[#0B0F19] border border-dark-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-sky-500 transition font-sans"
                {...register('bio')}
              />
            </div>

            {/* Skills Stack Comma-Separated Input */}
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Skills Stack (comma-separated)</label>
              <input
                type="text"
                placeholder="e.g. React, Node.js, Python, TypeScript, Docker"
                className="w-full bg-[#0B0F19] border border-dark-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-sky-500 transition"
                {...register('skillsText')}
              />
            </div>

            {/* Experience list editor */}
            <div className="border-t border-dark-border pt-6 space-y-4">
              <h4 className="text-sm font-bold text-white">Experience Settings</h4>
              
              {/* Current experiences mapping */}
              <div className="space-y-3">
                {experiencesList.length === 0 ? (
                  <p className="text-xs text-gray-500">No experience items added yet.</p>
                ) : (
                  experiencesList.map((exp, idx) => (
                    <div key={idx} className="bg-[#0B0F19] border border-dark-border p-3.5 rounded-xl flex justify-between items-start gap-4">
                      <div>
                        <p className="text-xs font-bold text-white">{exp.title} at {exp.company}</p>
                        <p className="text-[10px] text-gray-400">
                          {new Date(exp.startDate).getFullYear()} - {exp.current ? 'Present' : exp.endDate ? new Date(exp.endDate).getFullYear() : ''}
                        </p>
                        {exp.description && <p className="text-[10px] text-gray-500 mt-1">{exp.description}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => setExperiencesList(prev => prev.filter((_, i) => i !== idx))}
                        className="text-xs text-rose-400 hover:text-rose-300 font-semibold"
                      >
                        Remove
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Add experience form controls */}
              <div className="bg-[#0B0F19]/40 border border-dark-border/60 p-4 rounded-xl space-y-3">
                <span className="text-xs font-bold text-gray-300">Add Professional Experience Entry</span>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Job Title (e.g. Frontend Engineer)"
                    className="bg-[#0B0F19] border border-dark-border rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none"
                    value={newExp.title}
                    onChange={e => setNewExp(prev => ({ ...prev, title: e.target.value }))}
                  />
                  <input
                    type="text"
                    placeholder="Company Name (e.g. Google)"
                    className="bg-[#0B0F19] border border-dark-border rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none"
                    value={newExp.company}
                    onChange={e => setNewExp(prev => ({ ...prev, company: e.target.value }))}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[9px] text-gray-500 mb-0.5">Start Date</label>
                    <input
                      type="date"
                      className="w-full bg-[#0B0F19] border border-dark-border rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none"
                      value={newExp.startDate}
                      onChange={e => setNewExp(prev => ({ ...prev, startDate: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] text-gray-500 mb-0.5">End Date</label>
                    <input
                      type="date"
                      className="w-full bg-[#0B0F19] border border-dark-border rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none"
                      value={newExp.endDate}
                      disabled={newExp.current}
                      onChange={e => setNewExp(prev => ({ ...prev, endDate: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="current"
                    checked={newExp.current}
                    onChange={e => setNewExp(prev => ({ ...prev, current: e.target.checked, endDate: e.target.checked ? '' : prev.endDate }))}
                  />
                  <label htmlFor="current" className="text-xs text-gray-400 select-none">I currently work here</label>
                </div>
                <textarea
                  rows={2}
                  placeholder="Responsibilities & achievements..."
                  className="w-full bg-[#0B0F19] border border-dark-border rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none font-sans"
                  value={newExp.description}
                  onChange={e => setNewExp(prev => ({ ...prev, description: e.target.value }))}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newExp.title || !newExp.company || !newExp.startDate) {
                      alert('Job Title, Company, and Start Date are required to add an experience item.');
                      return;
                    }
                    setExperiencesList(prev => [...prev, newExp]);
                    setNewExp({ title: '', company: '', startDate: '', endDate: '', current: false, description: '' });
                  }}
                  className="bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 text-xs font-bold px-4 py-2 rounded-xl border border-sky-500/20 transition"
                >
                  + Add Experience Entry
                </button>
              </div>
            </div>

            {/* Education list editor */}
            <div className="border-t border-dark-border pt-6 space-y-4">
              <h4 className="text-sm font-bold text-white">Education Settings</h4>
              
              {/* Current educations mapping */}
              <div className="space-y-3">
                {educationList.length === 0 ? (
                  <p className="text-xs text-gray-500">No education items added yet.</p>
                ) : (
                  educationList.map((edu, idx) => (
                    <div key={idx} className="bg-[#0B0F19] border border-dark-border p-3.5 rounded-xl flex justify-between items-start gap-4">
                      <div>
                        <p className="text-xs font-bold text-white">{edu.degree} in {edu.fieldOfStudy}</p>
                        <p className="text-[10px] text-gray-400">{edu.school} • Class of {edu.endYear}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEducationList(prev => prev.filter((_, i) => i !== idx))}
                        className="text-xs text-rose-400 hover:text-rose-300 font-semibold"
                      >
                        Remove
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Add education form controls */}
              <div className="bg-[#0B0F19]/40 border border-dark-border/60 p-4 rounded-xl space-y-3">
                <span className="text-xs font-bold text-gray-300">Add Academic History Entry</span>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Degree (e.g. B.Tech / B.Sc)"
                    className="bg-[#0B0F19] border border-dark-border rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none"
                    value={newEdu.degree}
                    onChange={e => setNewEdu(prev => ({ ...prev, degree: e.target.value }))}
                  />
                  <input
                    type="text"
                    placeholder="Field of Study (e.g. Computer Science)"
                    className="bg-[#0B0F19] border border-dark-border rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none"
                    value={newEdu.fieldOfStudy}
                    onChange={e => setNewEdu(prev => ({ ...prev, fieldOfStudy: e.target.value }))}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="School / University"
                    className="bg-[#0B0F19] border border-dark-border rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none"
                    value={newEdu.school}
                    onChange={e => setNewEdu(prev => ({ ...prev, school: e.target.value }))}
                  />
                  <input
                    type="number"
                    placeholder="Graduation Year (e.g. 2026)"
                    className="bg-[#0B0F19] border border-dark-border rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none"
                    value={newEdu.endYear}
                    onChange={e => setNewEdu(prev => ({ ...prev, endYear: e.target.value }))}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!newEdu.degree || !newEdu.fieldOfStudy || !newEdu.school || !newEdu.endYear) {
                      alert('Degree, Field, School, and Graduation Year are all required to add an education item.');
                      return;
                    }
                    setEducationList(prev => [...prev, newEdu]);
                    setNewEdu({ degree: '', fieldOfStudy: '', school: '', endYear: '' });
                  }}
                  className="bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 text-xs font-bold px-4 py-2 rounded-xl border border-sky-500/20 transition"
                >
                  + Add Education Entry
                </button>
              </div>
            </div>

            {/* Resume upload */}
            <div className="border-t border-dark-border pt-6">
              <label className="block text-xs font-semibold text-gray-400 mb-2">Resume Document</label>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 bg-[#0B0F19] hover:bg-dark-border border border-dark-border px-4 py-2.5 rounded-xl cursor-pointer text-xs font-medium text-gray-300 transition duration-200">
                  {resumeLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
                  ) : (
                    <Upload className="w-4 h-4 text-sky-400" />
                  )}
                  {developer?.resumeUrl ? 'Update Resume PDF' : 'Upload Resume PDF'}
                  <input type="file" accept="application/pdf" className="hidden" onChange={handleResumeUpload} disabled={resumeLoading} />
                </label>
                {developer?.resumeUrl && (
                  <span className="text-xs text-emerald-400 font-semibold">Resume uploaded.</span>
                )}
              </div>
            </div>

            {/* Save details button */}
            <button
              type="submit"
              className="gradient-btn px-6 py-3 text-white font-medium rounded-xl text-sm transition"
            >
              Save Profile Details
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default Profile;
