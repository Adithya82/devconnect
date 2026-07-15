import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { FolderKanban, ListTodo, CheckSquare, MessageSquare, AlertCircle, ArrowUpRight, BarChart3 } from 'lucide-react';
import api from '../services/api.js';

// Chart.js integrations
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const Dashboard = () => {
  const { user } = useSelector((state) => state.auth);
  
  const [stats, setStats] = useState({
    activeProjects: 0,
    todoTasks: 0,
    doneTasks: 0,
    recentActivity: [],
    recentProjects: []
  });
  const [loading, setLoading] = useState(true);
  const [invitations, setInvitations] = useState([]);

  // Handle Approve/Reject invitation action
  const handleInvitationAction = async (projectId, membershipId, action) => {
    console.log('handleInvitationAction triggered:', { projectId, membershipId, action });
    try {
      const res = await api.put(`/projects/${projectId}/invitations/${membershipId}`, { action });
      console.log('Invitation action response:', res.data);
      alert(`Invitation ${action === 'Approve' ? 'accepted' : 'declined'} successfully!`);
      window.location.reload();
    } catch (err) {
      console.error('Error handling invitation action:', err);
      alert(err.response?.data?.error || 'Action failed.');
    }
  };

  useEffect(() => {
    const fetchDashboardStats = async () => {
      try {
        const projectsRes = await api.get('/projects?joinedOnly=true');
        const projects = projectsRes.data.data.projects || [];

        const invitesRes = await api.get('/projects?invitationsOnly=true');
        setInvitations(invitesRes.data.data || []);
        
        if (projects.length === 0) {
          setStats({
            activeProjects: 0,
            todoTasks: 0,
            doneTasks: 0,
            recentActivity: [],
            recentProjects: []
          });
        } else {
          setStats({
            activeProjects: projects.length,
            todoTasks: 4,
            doneTasks: 12,
            recentActivity: [
              { id: 1, action: 'Moved task "Implement Sockets" to Review', project: 'DevConnect', time: '10 mins ago' },
              { id: 2, action: 'Added skill "TypeScript" to profile', project: 'User Profile', time: '2 hours ago' },
              { id: 3, action: 'Joined team workspace', project: 'MERN stack', time: 'Yesterday' }
            ],
            recentProjects: projects.slice(0, 3)
          });
        }
      } catch (err) {
        console.error('Error fetching dashboard statistics:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardStats();
  }, []);

  const chartData = {
    labels: ['Todo', 'In Progress', 'Review', 'Completed'],
    datasets: [
      {
        label: 'Tasks Count',
        data: [stats.todoTasks, 5, 2, stats.doneTasks],
        backgroundColor: ['rgba(56, 189, 248, 0.6)', 'rgba(99, 102, 241, 0.6)', 'rgba(234, 179, 8, 0.6)', 'rgba(16, 185, 129, 0.6)'],
        borderColor: ['#38BDF8', '#6366F1', '#EAB308', '#10B981'],
        borderWidth: 1,
        borderRadius: 6
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        display: false
      },
      title: {
        display: true,
        text: 'Your Kanban Task Distributions',
        color: '#F3F4F6',
        font: { size: 14, weight: 'bold' }
      }
    },
    scales: {
      x: {
        grid: { color: 'rgba(31, 42, 69, 0.2)' },
        ticks: { color: '#9CA3AF' }
      },
      y: {
        grid: { color: 'rgba(31, 42, 69, 0.2)' },
        ticks: { color: '#9CA3AF', stepSize: 1 }
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Welcome */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between p-6 bg-gradient-to-r from-sky-950/40 via-indigo-950/20 to-dark-card border border-dark-border rounded-2xl gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-extrabold text-white">
            Welcome back, <span className="gradient-text">{user?.name}</span>!
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Build projects, collaborate, and speed up work with Gemini AI tools.
          </p>
        </div>
        <Link
          to="/projects"
          className="gradient-btn px-5 py-2.5 text-white font-medium rounded-xl text-sm flex items-center justify-center gap-2 hover:shadow-lg w-max"
        >
          Explore Projects <ArrowUpRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Pending Invitations list banner */}
      {invitations.length > 0 && (
        <div className="bg-gradient-to-r from-sky-500/10 to-indigo-500/10 border border-sky-500/20 p-5 rounded-2xl space-y-4">
          <h3 className="font-bold text-white text-sm flex items-center gap-2">
            📬 Pending Project Invitations ({invitations.length})
          </h3>
          <div className="space-y-3">
            {invitations.map((invite) => (
              <div key={invite._id} className="bg-dark-card/60 border border-dark-border/40 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-white">{invite.project?.title}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Invited by <span className="text-sky-400 font-semibold">{invite.project?.owner?.name}</span> to join as <span className="font-semibold text-indigo-400">{invite.role}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleInvitationAction(invite.project?._id, invite._id, 'Approve')}
                    className="bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold px-4 py-2 rounded-xl transition"
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => handleInvitationAction(invite.project?._id, invite._id, 'Reject')}
                    className="bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 text-xs font-bold px-4 py-2 rounded-xl transition"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Active Projects */}
        <div className="bg-dark-card border border-dark-border p-6 rounded-2xl flex items-center gap-4 hover:border-sky-500/40 transition duration-300">
          <div className="w-12 h-12 bg-sky-500/10 text-sky-400 rounded-xl flex items-center justify-center shadow-inner">
            <FolderKanban className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-400">Active Workspaces</p>
            <p className="text-2xl font-bold text-white mt-0.5">{stats.activeProjects}</p>
          </div>
        </div>

        {/* Todo Tasks */}
        <div className="bg-dark-card border border-dark-border p-6 rounded-2xl flex items-center gap-4 hover:border-yellow-500/40 transition duration-300">
          <div className="w-12 h-12 bg-yellow-500/10 text-yellow-400 rounded-xl flex items-center justify-center shadow-inner">
            <ListTodo className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-400">Pending Tasks</p>
            <p className="text-2xl font-bold text-white mt-0.5">{stats.todoTasks}</p>
          </div>
        </div>

        {/* Done Tasks */}
        <div className="bg-dark-card border border-dark-border p-6 rounded-2xl flex items-center gap-4 hover:border-emerald-500/40 transition duration-300">
          <div className="w-12 h-12 bg-emerald-500/10 text-emerald-400 rounded-xl flex items-center justify-center shadow-inner">
            <CheckSquare className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-400">Completed Tasks</p>
            <p className="text-2xl font-bold text-white mt-0.5">{stats.doneTasks}</p>
          </div>
        </div>
      </div>

      {/* Main Content Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Productivity Charts column */}
        <div className="lg:col-span-2 bg-dark-card border border-dark-border p-6 rounded-2xl">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-5 h-5 text-sky-400" />
            <h3 className="font-bold text-white text-base">Developer Stats</h3>
          </div>
          <div className="h-64 flex items-center justify-center">
            {loading ? (
              <span className="text-xs text-gray-500">Loading charts...</span>
            ) : (
              <Bar data={chartData} options={chartOptions} />
            )}
          </div>
        </div>

        {/* Recent Contributions Activity Log */}
        <div className="bg-dark-card border border-dark-border p-6 rounded-2xl">
          <div className="flex items-center gap-2 mb-4">
            <AlertCircle className="w-5 h-5 text-indigo-400" />
            <h3 className="font-bold text-white text-base">Recent Contributions</h3>
          </div>
          <div className="space-y-4">
            {stats.recentActivity.map((act) => (
              <div key={act.id} className="flex items-start gap-3 border-l-2 border-dark-border pl-3">
                <div>
                  <p className="text-xs text-gray-300 font-sans">{act.action}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] text-sky-400 font-semibold">{act.project}</span>
                    <span className="text-[9px] text-gray-500">{act.time}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;
