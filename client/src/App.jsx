import React, { useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { api } from './services/api';
import Sidebar from './components/Sidebar';
import ToastBanner from './components/ToastBanner';
import TaskFormModal from './components/TaskFormModal';
import ProgressModal from './components/ProgressModal';
import ConfirmModal from './components/ConfirmModal';
import DashboardPage from './pages/DashboardPage';
import TasksPage from './pages/TasksPage';
import WeeklyPlannerPage from './pages/WeeklyPlannerPage';
import InsightsPage from './pages/InsightsPage';
import FocusModePage from './pages/FocusModePage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  const [theme, setTheme] = useState(
    () => localStorage.getItem('cadence_theme') || 'light'
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [tasks, setTasks] = useState([]);
  const [settings, setSettings] = useState(null);
  const [planner, setPlanner] = useState(null);

  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState('');
  const [toast, setToast] = useState(null);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [progressTask, setProgressTask] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('cadence_theme', theme);
  }, [theme]);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 4000);
  }, []);

  const loadAllData = useCallback(async () => {
    setLoading(true);
    setBackendError('');
    try {
      const [tasksRes, settingsRes, plannerRes] = await Promise.all([
        api.getTasks(),
        api.getSettings(),
        api.getPlannerOverview(21),
      ]);
      setTasks(tasksRes.data || []);
      setSettings(settingsRes.data || null);
      setPlanner(plannerRes.data || null);
    } catch (err) {
      setBackendError(
        err.message ||
          'Unable to connect to the backend server or MongoDB database.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  async function refreshPlanAndTasks() {
    const [tasksRes, plannerRes] = await Promise.all([
      api.getTasks(),
      api.getPlannerOverview(21),
    ]);
    setTasks(tasksRes.data || []);
    setPlanner(plannerRes.data || null);
  }

  function handleToggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (settings) {
      api
        .updateSettings({ theme: next })
        .then((res) => setSettings(res.data))
        .catch(() => {});
    }
  }

  async function handleSaveTask(payload) {
    if (editingTask) {
      await api.updateTask(editingTask._id, payload);
      showToast('Task updated and workload recalculated.');
    } else {
      await api.createTask(payload);
      showToast('Task created and workload recalculated.');
    }
    await refreshPlanAndTasks();
  }

  async function handleConfirmDelete() {
    if (!deletingTask || isDeleting) return;
    setIsDeleting(true);
    try {
      await api.deleteTask(deletingTask._id);
      setDeletingTask(null);
      showToast('Task deleted.');
      await refreshPlanAndTasks();
    } catch (err) {
      showToast(err.message || 'Could not delete task.', 'error');
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleToggleTask(taskId) {
    try {
      await api.toggleTaskStatus(taskId);
      showToast('Task status updated.');
      await refreshPlanAndTasks();
    } catch (err) {
      showToast(err.message || 'Could not update task status.', 'error');
    }
  }

  async function handleToggleSubtask(task, subtaskIndex) {
    try {
      const updatedSubtasks = task.subtasks.map((s, idx) =>
        idx === subtaskIndex ? { ...s, isCompleted: !s.isCompleted } : s
      );
      await api.updateTask(task._id, { subtasks: updatedSubtasks });
      await refreshPlanAndTasks();
    } catch (err) {
      showToast(err.message || 'Could not update subtask.', 'error');
    }
  }

  async function handleRecordProgress(taskId, addMinutes) {
    await api.recordTaskProgress(taskId, { addMinutes });
    showToast('Progress recorded and workload recalculated.');
    await refreshPlanAndTasks();
  }

  async function handleSaveSettings(payload) {
    try {
      const res = await api.updateSettings(payload);
      setSettings(res.data);
      const plannerRes = await api.getPlannerOverview(21);
      setPlanner(plannerRes.data);
      showToast('Availability settings saved and plan updated.');
    } catch (err) {
      showToast(err.message || 'Could not save settings.', 'error');
      throw err;
    }
  }

  async function handleLoadSampleData(replace = true) {
    try {
      const res = await api.loadSampleData(replace);
      showToast(res.message || 'Sample tasks loaded.');
      await refreshPlanAndTasks();
    } catch (err) {
      showToast(err.message || 'Could not load sample data.', 'error');
    }
  }

  return (
    <BrowserRouter>
      <div className="app-shell">
        <Sidebar
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen((o) => !o)}
        />

        <div className="app-main">
          <header className="app-topbar">
            <div className="d-flex align-items-center gap-2">
              <span className="small fw-semibold text-muted-theme d-none d-sm-inline">
                Cadence Workload &amp; Conflict Planner
              </span>
            </div>

            <div className="d-flex align-items-center gap-2">
              <button
                type="button"
                className="btn btn-outline-theme btn-sm"
                onClick={handleToggleTheme}
                aria-label="Toggle light or dark theme"
              >
                <i
                  className={`bi ${
                    theme === 'dark' ? 'bi-sun-fill' : 'bi-moon-stars-fill'
                  } me-1`}
                />
                {theme === 'dark' ? 'Light' : 'Dark'}
              </button>

              <button
                type="button"
                className="btn btn-teal btn-sm"
                onClick={() => {
                  setEditingTask(null);
                  setTaskModalOpen(true);
                }}
                disabled={Boolean(backendError)}
              >
                <i className="bi bi-plus-lg me-1" />
                Add Task
              </button>
            </div>
          </header>

          <main className="app-content">
            {loading ? (
              <div className="surface-card text-center py-5">
                <div className="spinner-border text-secondary mb-3" role="status" />
                <div className="small text-muted-theme">
                  Loading your tasks and calculating workload...
                </div>
              </div>
            ) : backendError ? (
              <div className="surface-card border-danger">
                <div className="d-flex align-items-start gap-3">
                  <i className="bi bi-wifi-off fs-3 text-danger" />
                  <div>
                    <h5 className="fw-bold mb-1">Backend Connection Unavailable</h5>
                    <p className="small text-secondary-theme mb-3">
                      {backendError}
                    </p>
                    <p className="small text-muted-theme mb-3">
                      Make sure MongoDB is running and the Express server is started
                      on port 5000 (<code>npm run dev</code> inside <code>server/</code>).
                    </p>
                    <button
                      type="button"
                      className="btn btn-teal btn-sm"
                      onClick={loadAllData}
                    >
                      <i className="bi bi-arrow-clockwise me-1" />
                      Retry Connection
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <Routes>
                <Route
                  path="/"
                  element={
                    <DashboardPage
                      settings={settings}
                      tasks={tasks}
                      planner={planner}
                      onOpenNewTask={() => {
                        setEditingTask(null);
                        setTaskModalOpen(true);
                      }}
                      onOpenProgressModal={(task) => setProgressTask(task)}
                    />
                  }
                />
                <Route
                  path="/tasks"
                  element={
                    <TasksPage
                      tasks={tasks}
                      planner={planner}
                      onOpenNewTask={() => {
                        setEditingTask(null);
                        setTaskModalOpen(true);
                      }}
                      onEditTask={(task) => {
                        setEditingTask(task);
                        setTaskModalOpen(true);
                      }}
                      onDeleteTask={(task) => setDeletingTask(task)}
                      onToggleTask={handleToggleTask}
                      onToggleSubtask={handleToggleSubtask}
                      onOpenProgressModal={(task) => setProgressTask(task)}
                    />
                  }
                />
                <Route
                  path="/planner"
                  element={<WeeklyPlannerPage tasks={tasks} planner={planner} />}
                />
                <Route
                  path="/insights"
                  element={
                    <InsightsPage
                      tasks={tasks}
                      planner={planner}
                      onOpenNewTask={() => {
                        setEditingTask(null);
                        setTaskModalOpen(true);
                      }}
                    />
                  }
                />
                <Route
                  path="/focus"
                  element={
                    <FocusModePage
                      tasks={tasks}
                      onRecordProgress={handleRecordProgress}
                      onOpenNewTask={() => {
                        setEditingTask(null);
                        setTaskModalOpen(true);
                      }}
                    />
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <SettingsPage
                      settings={settings}
                      theme={theme}
                      onToggleTheme={handleToggleTheme}
                      onSaveSettings={handleSaveSettings}
                      onLoadSampleData={handleLoadSampleData}
                    />
                  }
                />
              </Routes>
            )}
          </main>
        </div>
      </div>

      <TaskFormModal
        show={taskModalOpen}
        initialTask={editingTask}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
      />

      <ProgressModal
        show={Boolean(progressTask)}
        task={progressTask}
        onClose={() => setProgressTask(null)}
        onSave={handleRecordProgress}
      />

      <ConfirmModal
        show={Boolean(deletingTask)}
        title="Delete Task?"
        message={`Are you sure you want to permanently delete "${deletingTask?.title}"?`}
        confirmLabel="Delete Task"
        confirmVariant="danger"
        isBusy={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingTask(null)}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </BrowserRouter>
  );
}
