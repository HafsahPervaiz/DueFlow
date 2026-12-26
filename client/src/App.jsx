import React, { useState, useEffect, useCallback } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { api } from './services/api';
import Sidebar from './components/Sidebar';
import ToastBanner from './components/ToastBanner';
import TaskFormModal from './components/TaskFormModal';
import ProgressModal from './components/ProgressModal';
import ConfirmModal from './components/ConfirmModal';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import TasksPage from './pages/TasksPage';
import WeeklyPlannerPage from './pages/WeeklyPlannerPage';
import InsightsPage from './pages/InsightsPage';
import FocusModePage from './pages/FocusModePage';
import SettingsPage from './pages/SettingsPage';

const PAGE_TITLES = {
  '/': 'Dashboard',
  '/tasks': 'Tasks',
  '/planner': 'Weekly planner',
  '/focus': 'Focus mode',
  '/insights': 'Insights',
  '/settings': 'Settings',
};

function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const pageTitle = PAGE_TITLES[location.pathname] || 'DueFlow';

  const [theme, setTheme] = useState(
    () => localStorage.getItem('dueflow_theme') || 'light'
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [tasks, setTasks] = useState([]);
  const [settings, setSettings] = useState(null);
  const [planner, setPlanner] = useState(null);

  const [loading, setLoading] = useState(false);
  const [backendError, setBackendError] = useState('');
  const [toast, setToast] = useState(null);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [progressTask, setProgressTask] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('dueflow_theme', theme);
  }, [theme]);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 4000);
  }, []);

  const loadWorkspaceData = useCallback(async () => {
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
      if (settingsRes.data?.theme) {
        setTheme(settingsRes.data.theme);
      }
    } catch (err) {
      if (err.status === 401) {
        setUser(null);
      } else {
        setBackendError(
          err.message || 'Unable to connect to the DueFlow backend server.'
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const checkSession = useCallback(async () => {
    setAuthChecking(true);
    setBackendError('');
    try {
      const meRes = await api.getMe();
      setUser(meRes.data);
      await loadWorkspaceData();
    } catch (err) {
      if (err.status === 401) {
        setUser(null);
      } else {
        setBackendError(
          err.message || 'Unable to reach the DueFlow backend server.'
        );
      }
    } finally {
      setAuthChecking(false);
    }
  }, [loadWorkspaceData]);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  async function refreshPlanAndTasks() {
    const [tasksRes, plannerRes] = await Promise.all([
      api.getTasks(),
      api.getPlannerOverview(21),
    ]);
    setTasks(tasksRes.data || []);
    setPlanner(plannerRes.data || null);
  }

  async function handleLogin(credentials) {
    const res = await api.login(credentials);
    setUser(res.data);
    await loadWorkspaceData();
    navigate('/');
    showToast(`Welcome back, ${res.data.firstName}!`);
  }

  async function handleRegister(payload) {
    const res = await api.register(payload);
    setUser(res.data);
    await loadWorkspaceData();
    navigate('/');
    showToast(`Account created. Welcome, ${res.data.firstName}!`);
  }

  async function handleLogout() {
    try {
      await api.logout();
    } catch {
      showToast('Sign-out failed. Your session may still be active. Please try again.', 'error');
      return;
    }
    setUser(null);
    setTasks([]);
    setSettings(null);
    setPlanner(null);
    setTaskModalOpen(false);
    setEditingTask(null);
    setProgressTask(null);
    setDeletingTask(null);
    navigate('/');
    showToast('Signed out.');
  }

  async function handleUpdateProfile(payload) {
    try {
      const res = await api.updateProfile(payload);
      setUser(res.data);
      showToast('Profile updated.');
    } catch (err) {
      showToast(err.message || 'Could not update profile.', 'error');
      throw err;
    }
  }

  function handleToggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (user && settings) {
      api
        .updateSettings({ theme: next })
        .then((res) => setSettings(res.data))
        .catch(() => {});
    }
  }

  async function handleSaveTask(payload) {
    if (editingTask) {
      await api.updateTask(editingTask._id, payload);
      showToast('Task updated.');
    } else {
      await api.createTask(payload);
      showToast('Task created.');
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
    showToast('Progress recorded.');
    await refreshPlanAndTasks();
  }

  async function handleSaveSettings(payload) {
    try {
      const res = await api.updateSettings(payload);
      setSettings(res.data);
      const plannerRes = await api.getPlannerOverview(21);
      setPlanner(plannerRes.data);
      showToast('Availability saved.');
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

  if (authChecking) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center">
        <div className="text-center">
          <div className="spinner-border text-secondary mb-2" role="status" />
          <div className="small text-secondary-theme">Loading DueFlow...</div>
        </div>
      </div>
    );
  }

  if (!user && !backendError) {
    return (
      <>
        <AuthPage
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onLogin={handleLogin}
          onRegister={handleRegister}
        />
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar
        user={user}
        mobileOpen={mobileNavOpen}
        onToggleMobile={() => setMobileNavOpen((o) => !o)}
        onCloseMobile={() => setMobileNavOpen(false)}
        onLogout={handleLogout}
      />

      <div className="app-main">
        <header className="app-topbar">
          <h5 className="fw-bold mb-0">{pageTitle}</h5>

          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-ghost-theme btn-sm"
              title="Search tasks"
              aria-label="Search tasks"
              onClick={() => navigate('/tasks')}
              disabled={Boolean(backendError)}
            >
              <i className="bi bi-search" />
            </button>

            <button
              type="button"
              className="theme-pill-toggle"
              onClick={handleToggleTheme}
              aria-label="Toggle light or dark theme"
              title="Toggle theme"
            >
              <i
                className={`bi ${
                  theme === 'dark' ? 'bi-moon-stars-fill' : 'bi-sun-fill text-accent'
                }`}
              />
              <i className="bi bi-circle-fill" style={{ fontSize: '0.45rem', opacity: 0.45 }} />
            </button>

            <button
              type="button"
              className="btn btn-accent btn-sm px-3"
              onClick={() => {
                setEditingTask(null);
                setTaskModalOpen(true);
              }}
              disabled={Boolean(backendError)}
            >
              <i className="bi bi-plus-lg me-1" />
              Add task
            </button>
          </div>
        </header>

        <main className="app-content">
          {loading ? (
            <div className="surface-card text-center py-5">
              <div className="spinner-border text-secondary mb-3" role="status" />
              <div className="small text-secondary-theme">
                Loading your schedule...
              </div>
            </div>
          ) : backendError ? (
            <div className="surface-card">
              <div className="d-flex align-items-start gap-3">
                <i className="bi bi-wifi-off fs-4 text-status-danger" />
                <div>
                  <h6 className="fw-semibold mb-1">
                    Backend Connection Unavailable
                  </h6>
                  <p className="small text-secondary-theme mb-3">
                    {backendError}
                  </p>
                  <button
                    type="button"
                    className="btn btn-accent btn-sm"
                    onClick={checkSession}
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
                    user={user}
                    tasks={tasks}
                    planner={planner}
                    theme={theme}
                    onOpenNewTask={() => {
                      setEditingTask(null);
                      setTaskModalOpen(true);
                    }}
                    onEditTask={(task) => {
                      setEditingTask(task);
                      setTaskModalOpen(true);
                    }}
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
                element={
                  <WeeklyPlannerPage
                    tasks={tasks}
                    planner={planner}
                    onEditTask={(task) => {
                      setEditingTask(task);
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
                path="/insights"
                element={
                  <InsightsPage
                    tasks={tasks}
                    planner={planner}
                    theme={theme}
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
                    user={user}
                    settings={settings}
                    theme={theme}
                    onToggleTheme={handleToggleTheme}
                    onUpdateProfile={handleUpdateProfile}
                    onSaveSettings={handleSaveSettings}
                    onLoadSampleData={handleLoadSampleData}
                    onLogout={handleLogout}
                  />
                }
              />
            </Routes>
          )}
        </main>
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
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}
