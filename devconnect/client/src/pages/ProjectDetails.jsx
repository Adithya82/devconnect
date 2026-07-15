import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams as useParamsRouter, Link } from 'react-router-dom';
import { FolderKanban, MessageSquare, Users, Settings, Plus, Sparkles, Loader2, Paperclip } from 'lucide-react';
import api from '../services/api.js';
import { setCurrentProject } from '../redux/slices/projectSlice.js';

// Subcomponents
import ProgressBoard from '../components/progress/ProgressBoard.jsx';
import ChatContainer from '../components/chat/ChatContainer.jsx';

const ProjectDetails = () => {
  const { projectId } = useParamsRouter();
  const dispatch = useDispatch();
  
  const { currentProject, members, userRole } = useSelector((state) => state.projects);
  const currentUser = useSelector((state) => state.auth.user);

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('progress'); // 'progress', 'chat', 'members'
  
  // Invite member state
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Developer');
  const [inviteLoading, setInviteLoading] = useState(false);
  const [joinRequests, setJoinRequests] = useState([]);
  const [files, setFiles] = useState([]);
  const [filesLoading, setFilesLoading] = useState(false);

  // Fetch project workspace data
  const loadProjectData = async () => {
    try {
      const res = await api.get(`/projects/${projectId}`);
      const { project, members, userRole } = res.data.data;
      dispatch(setCurrentProject({ project, members, userRole }));

      if (userRole === 'Team Lead') {
        const reqsRes = await api.get(`/projects/${projectId}/requests`);
        setJoinRequests(reqsRes.data.data || []);
      }
    } catch (err) {
      console.error('Error loading project details:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch all project files (aggregated from tasks)
  const loadProjectFiles = async () => {
    setFilesLoading(true);
    try {
      const res = await api.get(`/projects/${projectId}/tasks`);
      const tasksList = res.data.data || [];
      const allFiles = [];
      tasksList.forEach(task => {
        if (task.attachments && task.attachments.length > 0) {
          task.attachments.forEach(file => {
            allFiles.push({
              ...file,
              taskTitle: task.title,
              taskId: task._id
            });
          });
        }
      });
      setFiles(allFiles);
    } catch (err) {
      console.error('Error fetching project files:', err);
    } finally {
      setFilesLoading(false);
    }
  };

  // Handle Join Request Actions (Approve/Reject)
  const handleRequestAction = async (requestId, action) => {
    try {
      await api.put(`/projects/${projectId}/requests/${requestId}`, { action });
      alert(`User application has been ${action === 'Approve' ? 'approved' : 'rejected'}.`);
      loadProjectData();
    } catch (err) {
      console.error('Error handling join request:', err);
      alert(err.response?.data?.error || 'Action failed.');
    }
  };

  useEffect(() => {
    loadProjectData();
  }, [projectId]);

  useEffect(() => {
    if (activeTab === 'files') {
      loadProjectFiles();
    }
  }, [activeTab]);

  // Handle member invitation
  const handleInviteSubmit = async (e) => {
    e.preventDefault();
    if (!inviteEmail) return;
    setInviteLoading(true);
    try {
      // Find developer by email
      const userSearch = await api.get('/users', { params: { name: inviteEmail } });
      const developersList = userSearch.data.data.users || [];
      const match = developersList.find(d => d.email.toLowerCase() === inviteEmail.toLowerCase());
      
      if (!match) {
        alert('Developer not found with this email. Make sure they have registered an account.');
        setInviteLoading(false);
        return;
      }

      await api.post(`/projects/${projectId}/invitations`, {
        userId: match._id,
        role: inviteRole
      });
      alert('Project invitation sent to developer!');
      setInviteEmail('');
      loadProjectData();
    } catch (err) {
      console.error('Error sending invite:', err);
      alert(err.response?.data?.error || 'Invitation failed.');
    } finally {
      setInviteLoading(false);
    }
  };

  // Submit request to join project (for public guests view)
  const handleJoinRequest = async () => {
    try {
      await api.post(`/projects/${projectId}/requests`);
      alert('Join request sent to Project Lead!');
      loadProjectData();
    } catch (err) {
      console.error('Join request failed:', err);
      alert(err.response?.data?.error || 'Failed to submit join request. You may already be a team member or have a pending invitation.');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-24">
        <Loader2 className="w-10 h-10 text-sky-400 animate-spin" />
      </div>
    );
  }

  if (!currentProject) {
    return (
      <div className="text-center py-24 bg-dark-card border border-dark-border rounded-xl">
        <p className="text-gray-400 text-sm">Project workspace not found or unauthorized access.</p>
      </div>
    );
  }

  // Check if current user is approved project member
  const isApprovedMember = members.some(m => {
    const memberUserId = m.user?._id || m.user?.id || m.user;
    const currentUserId = currentUser?.id || currentUser?._id;
    return memberUserId?.toString() === currentUserId?.toString() && m.status === 'Approved';
  });

  return (
    <div className="space-y-6">
      
      {/* Top Banner details */}
      <div className="bg-dark-card border border-dark-border p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-extrabold text-white">{currentProject.title}</h1>
            <span className="text-[10px] text-sky-400 font-bold bg-sky-500/10 px-2 py-0.5 rounded uppercase">
              {currentProject.visibility}
            </span>
          </div>
          <p className="text-xs text-gray-400 mt-2 max-w-2xl leading-relaxed">{currentProject.description}</p>
        </div>

        {/* Join application handles */}
        {!isApprovedMember && (
          <button
            onClick={handleJoinRequest}
            className="gradient-btn px-5 py-2.5 text-white font-medium rounded-xl text-xs flex items-center justify-center gap-2 hover:shadow-lg transition h-max"
          >
            Apply to Join Team
          </button>
        )}
      </div>

      {/* Workspace Menu Tabs */}
      {isApprovedMember && (
        <>
          <div className="flex border-b border-dark-border gap-6">
            <button
              onClick={() => setActiveTab('progress')}
              className={`pb-3 text-sm font-semibold transition flex items-center gap-2 border-b-2 ${activeTab === 'progress' ? 'border-sky-500 text-sky-400' : 'border-transparent text-gray-400 hover:text-white'}`}
            >
              <FolderKanban className="w-4.5 h-4.5" /> Progress Board
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className={`pb-3 text-sm font-semibold transition flex items-center gap-2 border-b-2 ${activeTab === 'chat' ? 'border-sky-500 text-sky-400' : 'border-transparent text-gray-400 hover:text-white'}`}
            >
              <MessageSquare className="w-4.5 h-4.5" /> Team Chat Room
            </button>
            <button
              onClick={() => setActiveTab('members')}
              className={`pb-3 text-sm font-semibold transition flex items-center gap-2 border-b-2 ${activeTab === 'members' ? 'border-sky-500 text-sky-400' : 'border-transparent text-gray-400 hover:text-white'}`}
            >
              <Users className="w-4.5 h-4.5" /> Members & Invites
            </button>
            <button
              onClick={() => setActiveTab('files')}
              className={`pb-3 text-sm font-semibold transition flex items-center gap-2 border-b-2 ${activeTab === 'files' ? 'border-sky-500 text-sky-400' : 'border-transparent text-gray-400 hover:text-white'}`}
            >
              <Paperclip className="w-4.5 h-4.5" /> Files & Assets
            </button>
          </div>

          {/* Render Tab Contents */}
          <div className="pt-2">
            {activeTab === 'progress' && <ProgressBoard projectId={projectId} />}
            {activeTab === 'chat' && <ChatContainer projectId={projectId} />}
            
            {activeTab === 'members' && (
              <div className="space-y-6">
                {/* Pending Join Requests */}
                {userRole === 'Team Lead' && joinRequests.length > 0 && (
                  <div className="bg-dark-card border border-dark-border p-6 rounded-2xl space-y-4">
                    <h3 className="font-bold text-white text-base">Pending Join Requests ({joinRequests.length})</h3>
                    <div className="space-y-4">
                      {joinRequests.map((req) => (
                        <div key={req._id} className="flex items-center justify-between border-b border-dark-border/40 pb-3">
                          <Link to={`/profile/${req.user?._id}`} className="flex items-center gap-3 group hover:opacity-85 transition">
                            <img
                              src={req.user?.profilePicture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&h=80'}
                              alt="applicant"
                              className="w-8 h-8 rounded-full object-cover group-hover:border-sky-500/50 border border-transparent transition"
                            />
                            <div>
                              <p className="text-sm font-bold text-white group-hover:text-sky-400 transition">{req.user?.name}</p>
                              <p className="text-[10px] text-gray-400">{req.user?.email}</p>
                            </div>
                          </Link>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleRequestAction(req._id, 'Approve')}
                              className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition shadow-lg hover:shadow-emerald-500/20"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleRequestAction(req._id, 'Reject')}
                              className="bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition shadow-lg hover:shadow-rose-500/20"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  
                  {/* Invite member form */}
                  {userRole === 'Team Lead' && (
                    <div className="md:col-span-1 bg-dark-card border border-dark-border p-6 rounded-2xl space-y-4 h-max">
                      <h3 className="font-bold text-white text-base">Invite Developers</h3>
                      <form onSubmit={handleInviteSubmit} className="space-y-4">
                        <div>
                          <label className="block text-xs font-semibold text-gray-400 mb-1">Developer Email</label>
                          <input
                            type="email"
                            placeholder="developer@company.com"
                            className="w-full bg-[#0B0F19] border border-dark-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-sky-500 transition"
                            value={inviteEmail}
                            onChange={(e) => setInviteEmail(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-400 mb-1">Assign Role</label>
                          <select
                            className="w-full bg-[#0B0F19] border border-dark-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-sky-500 transition"
                            value={inviteRole}
                            onChange={(e) => setInviteRole(e.target.value)}
                          >
                            <option value="Developer">Developer</option>
                            <option value="Viewer">Viewer</option>
                          </select>
                        </div>
                        <button
                          type="submit"
                          disabled={inviteLoading}
                          className="w-full gradient-btn text-white font-medium py-3 rounded-xl text-xs flex items-center justify-center gap-1 transition"
                        >
                          {inviteLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Send Invite'}
                        </button>
                      </form>
                    </div>
                  )}

                  {/* Team roster logs */}
                  <div className={`${userRole === 'Team Lead' ? 'md:col-span-2' : 'md:col-span-3'} bg-dark-card border border-dark-border p-6 rounded-2xl space-y-4`}>
                    <h3 className="font-bold text-white text-base">Active Roster ({members.length})</h3>
                    <div className="space-y-4">
                      {members.map((mem) => (
                        <div key={mem._id} className="flex items-center justify-between border-b border-dark-border/40 pb-3">
                          <Link to={`/profile/${mem.user?._id}`} className="flex items-center gap-3 group hover:opacity-85 transition">
                            <img
                              src={mem.user?.profilePicture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&h=80'}
                              alt="member"
                              className="w-8 h-8 rounded-full object-cover group-hover:border-sky-500/50 border border-transparent transition"
                            />
                            <div>
                              <p className="text-sm font-bold text-white group-hover:text-sky-400 transition">{mem.user?.name}</p>
                              <p className="text-[10px] text-sky-400 font-semibold">{mem.role}</p>
                            </div>
                          </Link>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${mem.status === 'Approved' ? 'text-emerald-400 bg-emerald-500/10' : 'text-yellow-400 bg-yellow-500/10'}`}>
                            {mem.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              </div>
            )}

            {activeTab === 'files' && (
              <div className="bg-dark-card border border-dark-border p-6 rounded-2xl space-y-4">
                <h3 className="font-bold text-white text-base">Files & Attachments</h3>
                {filesLoading ? (
                  <div className="flex justify-center py-12">
                    <Loader2 className="w-6 h-6 text-sky-400 animate-spin" />
                  </div>
                ) : files.length === 0 ? (
                  <p className="text-xs text-gray-500 py-4 text-center">
                    No attachments uploaded to this project workspace yet. 
                    You can attach files directly to task cards inside the Kanban Board.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {files.map((file) => (
                      <div key={file._id} className="bg-dark-bg border border-dark-border/40 p-4 rounded-xl flex flex-col justify-between hover:border-sky-500/30 transition shadow-lg">
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 bg-sky-500/10 text-sky-400 rounded-lg flex items-center justify-center shrink-0">
                            <Paperclip className="w-5 h-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-white truncate leading-tight">{file.filename}</p>
                            <p className="text-[10px] text-gray-400 mt-1">
                              Task: <span className="font-semibold text-sky-400">{file.taskTitle}</span>
                            </p>
                            <p className="text-[9px] text-gray-500 mt-0.5">
                              Size: {file.size ? `${(file.size / 1024).toFixed(1)} KB` : 'Cloud Asset'}
                            </p>
                          </div>
                        </div>
                        <div className="border-t border-dark-border/40 pt-3 mt-4 flex items-center justify-between">
                          <span className="text-[9px] text-gray-500">{new Date(file.createdAt).toLocaleDateString()}</span>
                          <a
                            href={file.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-bold text-sky-400 hover:text-sky-300 transition"
                          >
                            Download/View
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}

    </div>
  );
};

export default ProjectDetails;
