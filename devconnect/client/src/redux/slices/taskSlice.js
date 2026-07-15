import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  tasks: [],
  loading: false,
  error: null,
};

const taskSlice = createSlice({
  name: 'tasks',
  initialState,
  reducers: {
    fetchTasksStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    fetchTasksSuccess: (state, action) => {
      state.tasks = action.payload;
      state.loading = false;
    },
    fetchTasksFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    addTask: (state, action) => {
      state.tasks.push(action.payload);
    },
    updateTaskInList: (state, action) => {
      const index = state.tasks.findIndex(t => t._id === action.payload._id);
      if (index !== -1) {
        state.tasks[index] = action.payload;
      }
    },
    removeTaskFromList: (state, action) => {
      state.tasks = state.tasks.filter(t => t._id !== action.payload);
    },
    updateTaskPositionLocal: (state, action) => {
      const { taskId, status, position } = action.payload;
      const task = state.tasks.find(t => t._id === taskId);
      if (task) {
        const oldStatus = task.status;
        const oldPos = task.position;

        // Simple local position shifts to mock drag/drop instantly in UI
        if (oldStatus !== status) {
          // Pull down remaining items in old column
          state.tasks.forEach(t => {
            if (t.status === oldStatus && t.position > oldPos) {
              t.position -= 1;
            }
          });
          // Shift items up in new column
          state.tasks.forEach(t => {
            if (t.status === status && t.position >= position) {
              t.position += 1;
            }
          });
        } else if (oldPos !== position) {
          if (oldPos < position) {
            state.tasks.forEach(t => {
              if (t.status === status && t.position > oldPos && t.position <= position) {
                t.position -= 1;
              }
            });
          } else {
            state.tasks.forEach(t => {
              if (t.status === status && t.position >= position && t.position < oldPos) {
                t.position += 1;
              }
            });
          }
        }
        task.status = status;
        task.position = position;
        state.tasks.sort((a, b) => a.position - b.position);
      }
    }
  },
});

export const {
  fetchTasksStart,
  fetchTasksSuccess,
  fetchTasksFailure,
  addTask,
  updateTaskInList,
  removeTaskFromList,
  updateTaskPositionLocal
} = taskSlice.actions;

export default taskSlice.reducer;
