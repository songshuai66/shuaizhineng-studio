import { create } from 'zustand';

const useScraperStore = create((set, get) => ({
  tasks: {},

  addTask: (taskId, url) => {
    if (!taskId) return;
    set(state => ({
      tasks: {
        ...state.tasks,
        [taskId]: { taskId, url, status: 'processing', progress: 'opening', progressDetail: '正在打开页面...' },
      },
    }));
  },

  updateTask: (taskId, data) => set(state => {
    const existing = state.tasks[taskId];
    if (!existing) return state;
    return {
      tasks: {
        ...state.tasks,
        [taskId]: { ...existing, ...data },
      },
    };
  }),

  removeTask: (taskId) => set(state => {
    const next = { ...state.tasks };
    delete next[taskId];
    return { tasks: next };
  }),

  modalOpen: false,
  activeTaskId: null,

  openModal: (taskId) => set({ modalOpen: true, activeTaskId: taskId || null }),

  closeModal: () => set({ modalOpen: false }),

  pendingCount: () => {
    return Object.values(get().tasks).filter(t => t.status === 'processing').length;
  },
}));

export default useScraperStore;
