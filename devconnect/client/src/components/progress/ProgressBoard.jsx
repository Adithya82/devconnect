import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Plus, CheckSquare, MessageSquare, Paperclip, Sparkles, Loader2, X, PlusCircle } from 'lucide-react';
import api from '../../services/api.js';
import { fetchTasksStart, fetchTasksSuccess, fetchTasksFailure, addTask, updateTaskInList, removeTaskFromList, updateTaskPositionLocal } from '../../redux/slices/taskSlice.js';

const COLUMNS = ['Todo', 'In Progress', 'Review', 'Done'];

const ProgressBoard = ({ projectId }) => {
  const dispatch = useDispatch();
  const { tasks, loading } = useSelector((state) => state.tasks);
  const { members } = useSelector((state) => state.projects);

  const [showAddModal, setShowAddModal] = useState(false);
  const [targetColumn, setTargetColumn] = useState('Todo');
  const [selectedTask, setSelectedTask] = useState(null);
  
  // Task form fields
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState('Medium');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [taskLabels, setTaskLabels] = useState('');

  // AI & Comments state inside detail modal
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [aiSummary, setAiSummary] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const fetchTasks = async () => {
    dispatch(fetchTasksStart());
    try {
      const res = await api.get(`/projects/${projectId}/tasks`);
      dispatch(fetchTasksSuccess(res.data.data));
    } catch (err) {
      dispatch(fetchTasksFailure(err.response?.data?.error || 'Failed to fetch tasks.'));
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [projectId]);

  // Handle Drag and Drop
  const handleDragStart = (e, taskId) => {
    e.dataTransfer.setData('text/plain', taskId);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = async (e, columnStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain');
    const task = tasks.find(t => t._id === taskId);
    if (!task) return;

    // Calculate position trailing the column
    const columnTasks = tasks.filter(t => t.status === columnStatus);
    const newPosition = columnTasks.length;

    // Dispatch locally for instant render reorder
    dispatch(updateTaskPositionLocal({ taskId, status: columnStatus, position: newPosition }));

    try {
      await api.put(`/tasks/${taskId}`, { status: columnStatus, position: newPosition });
    } catch (err) {
      console.error('Drag and drop database sync failed, reloading board:', err);
      fetchTasks();
    }
  };

  // Submit new task
  const handleAddTaskSubmit = async (e) => {
    e.preventDefault();
    if (!taskTitle) return;

    try {
      const labelsArray = taskLabels ? taskLabels.split(',').map(l => l.trim()).filter(Boolean) : [];
      const res = await api.post(`/projects/${projectId}/tasks`, {
        title: taskTitle,
        description: taskDesc,
        status: targetColumn,
        priority: taskPriority,
        assignee: taskAssignee || null,
        labels: labelsArray
      });

      dispatch(addTask(res.data.data));
      setShowAddModal(false);
      // reset form
      setTaskTitle('');
      setTaskDesc('');
      setTaskPriority('Medium');
      setTaskAssignee('');
      setTaskLabels('');
    } catch (err) {
      console.error('Error creating task:', err);
    }
  };

  // Load comments when task details are viewed
  const handleViewTaskDetails = async (task) => {
    setSelectedTask(task);
    setAiSummary('');
    try {
      const res = await api.get(`/tasks/${task._id}/comments`);
      setComments(res.data.data);
    } catch (err) {
      console.error('Error fetching comments:', err);
    }
  };

  // Submit comment
  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!newComment) return;
    try {
      const res = await api.post(`/tasks/${selectedTask._id}/comments`, { content: newComment });
      setComments(prev => [res.data.data, ...prev]);
      
      // Update task comments count locally
      const updatedTask = { ...selectedTask, commentsCount: selectedTask.commentsCount + 1 };
      dispatch(updateTaskInList(updatedTask));
      setSelectedTask(updatedTask);
      setNewComment('');
    } catch (err) {
      console.error('Comment failed:', err);
    }
  };

  // AI Task summary (Gemini integration trigger)
  const handleAITaskSummary = async () => {
    setAiLoading(true);
    try {
      const res = await api.post('/ai/task-summary', { taskId: selectedTask._id });
      setAiSummary(res.data.data.summary);
    } catch (err) {
      console.error('AI summary failed:', err);
      alert('Gemini summary failed. Make sure API key is configured.');
    } finally {
      setAiLoading(false);
    }
  };

  // Upload file attachment to task
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await api.post(`/tasks/${selectedTask._id}/attachments`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const newFile = res.data.data;
      const updatedAttachments = [...(selectedTask.attachments || []), newFile];
      const updatedTask = { ...selectedTask, attachments: updatedAttachments };

      dispatch(updateTaskInList(updatedTask));
      setSelectedTask(updatedTask);
      alert('File uploaded successfully!');
    } catch (err) {
      console.error('File upload failed:', err);
      alert(err.response?.data?.error || 'File upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Board columns wrapper */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 select-none">
        {COLUMNS.map((col) => {
          const colTasks = tasks.filter(t => t.status === col).sort((a, b) => a.position - b.position);

          return (
            <div
              key={col}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, col)}
              className="progress-column p-4 rounded-2xl flex flex-col min-h-[500px]"
            >
              {/* Header column title */}
              <div className="flex items-center justify-between mb-4 border-b border-dark-border/40 pb-2">
                <span className="font-bold text-sm text-gray-200">{col} ({colTasks.length})</span>
                <button
                  onClick={() => { setTargetColumn(col); setShowAddModal(true); }}
                  className="text-gray-400 hover:text-white transition"
                >
                  <PlusCircle className="w-4.5 h-4.5" />
                </button>
              </div>

              {/* Tasks List */}
              <div className="flex-1 space-y-3">
                {colTasks.map((task) => (
                  <div
                    key={task._id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, task._id)}
                    onClick={() => handleViewTaskDetails(task)}
                    className="bg-dark-card border border-dark-border p-4 rounded-xl cursor-grab active:cursor-grabbing hover:border-sky-500/30 transition duration-200 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded ${
                        task.priority === 'Critical' ? 'text-red-400 bg-red-500/10' :
                        task.priority === 'High' ? 'text-orange-400 bg-orange-500/10' :
                        task.priority === 'Medium' ? 'text-yellow-400 bg-yellow-500/10' :
                        'text-sky-400 bg-sky-500/10'
                      }`}>
                        {task.priority}
                      </span>
                      {task.assignee && (
                        <img
                          src={task.assignee.profilePicture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&h=80'}
                          alt="assignee"
                          className="w-5 h-5 rounded-full object-cover border border-dark-border"
                        />
                      )}
                    </div>
                    <h4 className="text-sm font-bold text-white line-clamp-1 leading-snug">{task.title}</h4>
                    <p className="text-[11px] text-gray-400 line-clamp-2 leading-relaxed">{task.description}</p>
                    
                    {/* Bottom metrics counts */}
                    <div className="flex items-center justify-between border-t border-dark-border/40 pt-2.5 text-gray-500 text-[10px]">
                      <div className="flex items-center gap-2">
                        {task.commentsCount > 0 && (
                          <span className="flex items-center gap-0.5"><MessageSquare className="w-3 h-3" /> {task.commentsCount}</span>
                        )}
                        {task.attachments?.length > 0 && (
                          <span className="flex items-center gap-0.5"><Paperclip className="w-3 h-3" /> {task.attachments.length}</span>
                        )}
                      </div>
                      {task.dueDate && (
                        <span>Due {new Date(task.dueDate).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Task Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-dark-card border border-dark-border w-full max-w-md p-6 rounded-2xl shadow-2xl relative">
            <button onClick={() => setShowAddModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white transition">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-white mb-6">Create Card in {targetColumn}</h3>

            <form onSubmit={handleAddTaskSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">Task Title</label>
                <input
                  type="text"
                  placeholder="e.g. Wireframe design"
                  className="w-full bg-[#0B0F19] border border-dark-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-sky-500 transition"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">Description</label>
                <textarea
                  rows={3}
                  placeholder="Outline task scopes..."
                  className="w-full bg-[#0B0F19] border border-dark-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-sky-500 transition font-sans"
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1">Priority</label>
                  <select
                    className="w-full bg-[#0B0F19] border border-dark-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-sky-500 transition"
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value)}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1">Assignee</label>
                  <select
                    className="w-full bg-[#0B0F19] border border-dark-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-sky-500 transition"
                    value={taskAssignee}
                    onChange={(e) => setTaskAssignee(e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {members.filter(m => m.status === 'Approved').map(m => (
                      <option key={m.user?._id} value={m.user?._id}>{m.user?.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">Labels (comma separated)</label>
                <input
                  type="text"
                  placeholder="UI, Frontend, Bug"
                  className="w-full bg-[#0B0F19] border border-dark-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-sky-500 transition"
                  value={taskLabels}
                  onChange={(e) => setTaskLabels(e.target.value)}
                />
              </div>

              <button type="submit" className="w-full gradient-btn text-white font-medium py-3 rounded-xl text-sm transition">
                Add Task Card
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Task Details & Comments & AI Summary Modal */}
      {selectedTask && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-dark-card border border-dark-border w-full max-w-2xl p-6 rounded-2xl shadow-2xl relative max-h-[85vh] overflow-y-auto space-y-6">
            <button onClick={() => setSelectedTask(null)} className="absolute top-4 right-4 text-gray-400 hover:text-white transition">
              <X className="w-5 h-5" />
            </button>

            <div>
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-bold text-white leading-tight">{selectedTask.title}</h3>
                <span className="text-[10px] bg-dark-border px-2 py-0.5 rounded text-gray-400">{selectedTask.status}</span>
              </div>
              <p className="text-xs text-gray-400 mt-2 leading-relaxed">{selectedTask.description || 'No description provided.'}</p>
            </div>

            {/* AI Summary Section */}
            <div className="border-t border-dark-border pt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-gray-300">Gemini Task Briefing</span>
                <button
                  onClick={handleAITaskSummary}
                  disabled={aiLoading}
                  className="text-[11px] text-sky-400 hover:text-indigo-400 flex items-center gap-1 font-bold disabled:opacity-50 transition"
                >
                  {aiLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <><Sparkles className="w-3.5 h-3.5" /> Summarize</>}
                </button>
              </div>
              {aiSummary ? (
                <div className="bg-[#0B0F19]/40 border border-dark-border/60 p-3 rounded-xl text-xs text-gray-300 leading-relaxed font-sans">
                  {aiSummary}
                </div>
              ) : (
                <p className="text-[11px] text-gray-500">No active AI brief. Click Summarize to parse comments/requirements.</p>
              )}
            </div>

            {/* Attachments Section */}
            <div className="border-t border-dark-border pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-300">Attachments ({selectedTask.attachments?.length || 0})</span>
                <label className="text-[11px] text-sky-400 hover:text-sky-300 flex items-center gap-1 font-bold cursor-pointer transition">
                  {uploading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" /> Add File
                    </>
                  )}
                  <input type="file" className="hidden" onChange={handleFileUpload} disabled={uploading} />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3 max-h-32 overflow-y-auto pr-1">
                {!selectedTask.attachments || selectedTask.attachments.length === 0 ? (
                  <p className="text-[11px] text-gray-500 col-span-2">No attachments uploaded yet.</p>
                ) : (
                  selectedTask.attachments.map((file) => (
                    <a
                      key={file._id}
                      href={file.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-[#0B0F19] border border-dark-border/40 p-2.5 rounded-xl hover:border-sky-500/30 transition flex items-center gap-2 text-left"
                    >
                      <Paperclip className="w-4 h-4 text-sky-400 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-bold text-white truncate leading-tight">{file.filename}</p>
                        <p className="text-[9px] text-gray-500">
                          {file.size ? `${(file.size / 1024).toFixed(1)} KB` : 'Cloud Asset'}
                        </p>
                      </div>
                    </a>
                  ))
                )}
              </div>
            </div>

            {/* Comments Thread */}
            <div className="border-t border-dark-border pt-4 space-y-4">
              <span className="text-xs font-bold text-gray-300">Discussion Room ({comments.length})</span>
              <form onSubmit={handleCommentSubmit} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Post comment to thread..."
                  className="flex-1 bg-[#0B0F19] border border-dark-border rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-sky-500 transition"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                />
                <button type="submit" className="gradient-btn px-4 py-2 text-white text-xs font-bold rounded-xl transition">
                  Send
                </button>
              </form>

              <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
                {comments.map((comm) => (
                  <div key={comm._id} className="flex items-start gap-2 text-xs">
                    <img
                      src={comm.user?.profilePicture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&h=80'}
                      alt="avatar"
                      className="w-6 h-6 rounded-full object-cover mt-0.5"
                    />
                    <div className="bg-[#0B0F19] p-2.5 rounded-xl border border-dark-border/40 flex-1">
                      <p className="font-semibold text-white">{comm.user?.name}</p>
                      <p className="text-gray-400 mt-0.5">{comm.content}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default ProgressBoard;
