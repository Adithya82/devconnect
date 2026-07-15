import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { Search, Plus, Filter, Loader2, Sparkles, X, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../services/api.js';

const Projects = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  
  // Search/Filters states
  const [search, setSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const { register, handleSubmit, setValue, getValues, reset, formState: { errors } } = useForm();

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const res = await api.get('/projects', {
        params: {
          search,
          tag: selectedTag,
          page,
          limit: 6
        }
      });
      setProjects(res.data.data.projects);
      setTotalPages(res.data.data.pagination.pages || 1);
    } catch (err) {
      console.error('Error loading projects list:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [search, selectedTag, page]);

  // Submit new project workspace handler
  const onSubmit = async (data) => {
    try {
      const tagsArray = data.tagsString ? data.tagsString.split(',').map(t => t.trim()).filter(Boolean) : [];
      await api.post('/projects', {
        title: data.title,
        description: data.description,
        visibility: data.visibility,
        techTags: tagsArray
      });
      setShowCreateModal(false);
      reset();
      fetchProjects();
    } catch (err) {
      console.error('Error creating project:', err);
    }
  };

  // AI Description Generator Trigger (Gemini integration helper)
  const handleAIDescription = async () => {
    const title = getValues('title');
    const tagsString = getValues('tagsString');
    if (!title) {
      alert('Please fill in the project title first so the AI has context.');
      return;
    }
    setAiLoading(true);
    try {
      const tagsArray = tagsString ? tagsString.split(',').map(t => t.trim()).filter(Boolean) : [];
      const res = await api.post('/ai/project-description', {
        title,
        techTags: tagsArray,
        goal: 'General developer collaboration workspace with task boards and real-time messaging'
      });
      
      // Load generated outline text directly into form field
      setValue('description', res.data.data.description);
    } catch (err) {
      console.error('AI generation failed:', err);
      alert('Failed to generate description with Gemini. Ensure key is configured.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top action header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Find Projects</h1>
          <p className="text-sm text-gray-400 mt-1">Discover teams and pitch join requests to start collaborating.</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="gradient-btn px-5 py-3 text-white font-medium rounded-xl text-sm flex items-center justify-center gap-2 hover:shadow-lg transition"
        >
          <Plus className="w-4 h-4" /> Create Workspace
        </button>
      </div>

      {/* Search and filter bar layout */}
      <div className="flex flex-col md:flex-row gap-4 bg-dark-card border border-dark-border p-4 rounded-xl">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3.5 w-4.5 h-4.5 text-gray-500" />
          <input
            type="text"
            placeholder="Search workspaces by name or keywords..."
            className="w-full bg-dark-bg border border-dark-border pl-10 pr-4 py-3 rounded-xl text-sm text-white focus:outline-none focus:border-sky-500 transition"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <div className="flex items-center gap-3">
          <Filter className="w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Filter by tag (e.g. React)"
            className="bg-dark-bg border border-dark-border px-4 py-3 rounded-xl text-sm text-white focus:outline-none focus:border-sky-500 transition"
            value={selectedTag}
            onChange={(e) => { setSelectedTag(e.target.value); setPage(1); }}
          />
        </div>
      </div>

      {/* Grid listing */}
      {loading ? (
        <div className="flex justify-center items-center py-24">
          <Loader2 className="w-10 h-10 text-sky-400 animate-spin" />
        </div>
      ) : projects.length === 0 ? (
        <div className="text-center py-24 bg-dark-card border border-dark-border rounded-xl">
          <p className="text-gray-400 text-sm">No public projects match current search tags.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((proj) => (
            <div key={proj._id} className="bg-dark-card border border-dark-border p-6 rounded-2xl flex flex-col justify-between hover:border-sky-500/30 transition duration-300">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-sky-400 bg-sky-500/10 px-2.5 py-1 rounded-md">
                    {proj.visibility}
                  </span>
                  <span className="text-xs text-gray-500">
                    {proj.status}
                  </span>
                </div>
                <h3 className="font-bold text-lg text-white mb-2 line-clamp-1">{proj.title}</h3>
                <p className="text-xs text-gray-400 line-clamp-3 mb-4 leading-relaxed">{proj.description}</p>
              </div>

              <div>
                {/* Tech Tags */}
                <div className="flex flex-wrap gap-1.5 mb-6">
                  {proj.techTags.slice(0, 3).map((tag, idx) => (
                    <span key={idx} className="text-[9px] bg-dark-border text-gray-300 px-2 py-0.5 rounded">
                      {tag}
                    </span>
                  ))}
                  {proj.techTags.length > 3 && (
                    <span className="text-[9px] text-gray-500 self-center">+{proj.techTags.length - 3} more</span>
                  )}
                </div>

                {/* Owner info & Open workspace link */}
                <div className="flex items-center justify-between border-t border-dark-border pt-4">
                  <div className="flex items-center gap-2">
                    <img
                      src={proj.owner?.profilePicture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&h=80'}
                      alt="owner"
                      className="w-6 h-6 rounded-full object-cover"
                    />
                    <span className="text-[11px] text-gray-400 line-clamp-1">{proj.owner?.name}</span>
                  </div>
                  <Link
                    to={`/projects/${proj._id}`}
                    className="text-xs font-bold text-sky-400 hover:text-sky-300 flex items-center gap-1 transition"
                  >
                    Open Workspace
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 pt-6">
          <button
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
            className="p-2 border border-dark-border hover:bg-dark-border/40 text-gray-400 hover:text-white rounded-lg disabled:opacity-40 transition"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-xs text-gray-400">Page {page} of {totalPages}</span>
          <button
            disabled={page === totalPages}
            onClick={() => setPage(page + 1)}
            className="p-2 border border-dark-border hover:bg-dark-border/40 text-gray-400 hover:text-white rounded-lg disabled:opacity-40 transition"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Create Project Modal Box */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-dark-card border border-dark-border w-full max-w-lg p-6 rounded-2xl shadow-2xl relative">
            <button
              onClick={() => { setShowCreateModal(false); reset(); }}
              className="absolute top-4 right-4 text-gray-400 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-white mb-6">Create New Workspace</h3>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">Project Name</label>
                <input
                  type="text"
                  placeholder="e.g. Chat application"
                  className="w-full bg-[#0B0F19] border border-dark-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-sky-500 transition"
                  {...register('title', { required: 'Project title is required' })}
                />
                {errors.title && <span className="text-[10px] text-rose-500 mt-1 block">{errors.title.message}</span>}
              </div>

              {/* Tags */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">Tech Stack (comma separated)</label>
                <input
                  type="text"
                  placeholder="React, Node, MongoDB, Tailwind"
                  className="w-full bg-[#0B0F19] border border-dark-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-sky-500 transition"
                  {...register('tagsString')}
                />
              </div>

              {/* Description */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-gray-400">Description</label>
                  <button
                    type="button"
                    onClick={handleAIDescription}
                    disabled={aiLoading}
                    className="text-[11px] text-sky-400 hover:text-indigo-400 flex items-center gap-1 font-bold disabled:opacity-50 transition"
                  >
                    {aiLoading ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" /> Generate with AI
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  rows={4}
                  placeholder="Outline key details, scope, and objectives of the project..."
                  className="w-full bg-[#0B0F19] border border-dark-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-sky-500 transition font-sans"
                  {...register('description', { required: 'Project description is required' })}
                />
                {errors.description && <span className="text-[10px] text-rose-500 mt-1 block">{errors.description.message}</span>}
              </div>

              {/* Visibility */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">Visibility Mode</label>
                <select
                  className="w-full bg-[#0B0F19] border border-dark-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-sky-500 transition"
                  {...register('visibility')}
                  defaultValue="Public"
                >
                  <option value="Public">Public (visible to everyone)</option>
                  <option value="Private">Private (members only)</option>
                </select>
              </div>

              {/* Submit */}
              <button
                type="submit"
                className="w-full gradient-btn text-white font-medium py-3 rounded-xl text-sm transition"
              >
                Create Workspace
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Projects;
