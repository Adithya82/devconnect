import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  projects: [],
  currentProject: null,
  members: [],
  userRole: null, // role in the current project (Team Lead, Developer, Viewer)
  loading: false,
  error: null,
};

const projectSlice = createSlice({
  name: 'projects',
  initialState,
  reducers: {
    fetchProjectsStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    fetchProjectsSuccess: (state, action) => {
      state.projects = action.payload;
      state.loading = false;
    },
    fetchProjectsFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    setCurrentProject: (state, action) => {
      const { project, members, userRole } = action.payload;
      state.currentProject = project;
      state.members = members || [];
      state.userRole = userRole || null;
    },
    addProject: (state, action) => {
      state.projects.unshift(action.payload);
    },
    updateProjectInList: (state, action) => {
      const index = state.projects.findIndex(p => p._id === action.payload._id);
      if (index !== -1) {
        state.projects[index] = action.payload;
      }
      if (state.currentProject?._id === action.payload._id) {
        state.currentProject = action.payload;
      }
    },
    removeProjectFromList: (state, action) => {
      state.projects = state.projects.filter(p => p._id !== action.payload);
      if (state.currentProject?._id === action.payload) {
        state.currentProject = null;
        state.members = [];
        state.userRole = null;
      }
    }
  },
});

export const {
  fetchProjectsStart,
  fetchProjectsSuccess,
  fetchProjectsFailure,
  setCurrentProject,
  addProject,
  updateProjectInList,
  removeProjectFromList
} = projectSlice.actions;

export default projectSlice.reducer;
