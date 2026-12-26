import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Chart as ChartJS, ArcElement, Tooltip } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import { formatDuration, getRiskBadgeClass } from '../utils/formatters';

ChartJS.register(ArcElement, Tooltip);

function WorkloadDoughnut({ percent, allocated, available, theme }) {
  const clamped = Math.min(100, Math.max(0, percent || 0));
  const remaining = Math.max(0, 100 - clamped);
  const isDark = theme === 'dark';

  const activeColor =
    clamped > 95
      ? isDark
        ? '#E88A80'
        : '#B94A3E'
      : isDark
      ? '#E09662'
      : '#D9824C';

  const trackColor = isDark ? '#323932' : '#FFFFFF';

  const data = {
    datasets: [
      {
        data: [clamped, remaining],
        backgroundColor: [activeColor, trackColor],
        borderWidth: 0,
        cutout: '76%',
      },
    ],
  };

  return (
    <div
      className="position-relative d-flex align-items-center justify-content-center flex-shrink-0"
      style={{ width: '124px', height: '124px' }}
    >
      <Doughnut
        data={data}
        options={{
          responsive: true,
          maintainAspectRatio: true,
          plugins: { tooltip: { enabled: false }, legend: { display: false } },
          rotation: 0,
        }}
      />
      <div className="position-absolute text-center" style={{ pointerEvents: 'none' }}>
        <div className="fw-bold fs-4 lh-1">{clamped}%</div>
        <div
          className="text-secondary-theme mt-1"
          style={{ fontSize: '0.7rem', lineHeight: 1.15 }}
        >
          {formatDuration(allocated)} of {formatDuration(available)}
          <br />
          planned
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage({
  user,
  tasks,
  planner,
  theme,
  onEditTask,
  onOpenNewTask,
}) {
  const navigate = useNavigate();

  const summary = planner?.summary || {
    totalTasks: 0,
    activeTasks: 0,
    completedTasks: 0,
    atRiskCount: 0,
    todayAvailableMinutes: 0,
    todayAllocatedMinutes: 0,
    todayUtilisationPercent: 0,
  };

  const accomplishments = planner?.accomplishments || { completedToday: 0 };
  const todayPlan = planner?.dailySchedule?.[0];
  const conflicts = planner?.conflicts || [];
  const evaluations = planner?.taskEvaluations || [];
  const taskMap = new Map((tasks || []).map((t) => [t._id, t]));

  return (
    <div className="d-flex flex-column gap-4">
      {/* Welcome Banner + Circular Workload Utilisation */}
      <div className="welcome-banner d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div>
          <h3 className="fw-bold mb-1" style={{ fontSize: '1.65rem' }}>
            Welcome, {user?.firstName || 'there'}!
          </h3>
          <p className="text-secondary-theme mb-0">
            Plan your workload and spot deadline conflicts early.
          </p>
        </div>

        <WorkloadDoughnut
          percent={summary.todayUtilisationPercent}
          allocated={summary.todayAllocatedMinutes}
          available={summary.todayAvailableMinutes}
          theme={theme}
        />
      </div>

      {/* Contextual Conflict Warning (only when genuine conflicts exist) */}
      {conflicts.length > 0 && (
        <div className="conflict-banner d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div className="d-flex align-items-start gap-2">
            <i className="bi bi-exclamation-triangle text-status-danger mt-1" />
            <div>
              <div className="fw-semibold small">{conflicts[0].message}</div>
              {conflicts.length > 1 && (
                <div className="small text-secondary-theme">
                  +{conflicts.length - 1} more deadline{' '}
                  {conflicts.length - 1 === 1 ? 'conflict' : 'conflicts'} detected
                </div>
              )}
            </div>
          </div>
          <Link to="/planner" className="btn btn-outline-theme btn-sm flex-shrink-0">
            Review plan
          </Link>
        </div>
      )}

      {/* Three Coordinated Summary Cards */}
      <div className="row g-3">
        <div className="col-md-4">
          <Link to="/tasks?filter=active" className="kpi-link h-100">
            <div className="d-flex align-items-center gap-3">
              <span
                className="d-inline-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                style={{
                  width: '46px',
                  height: '46px',
                  backgroundColor: 'var(--sage-soft)',
                  color: 'var(--sage-primary)',
                }}
              >
                <i className="bi bi-list-ul fs-5" />
              </span>
              <div>
                <div className="small text-secondary-theme">Active tasks</div>
                <div className="fw-bold fs-4 lh-sm">{summary.activeTasks}</div>
              </div>
            </div>
          </Link>
        </div>

        <div className="col-md-4">
          <Link to="/tasks?filter=completed" className="kpi-link h-100">
            <div className="d-flex align-items-center gap-3">
              <span
                className="d-inline-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                style={{
                  width: '46px',
                  height: '46px',
                  backgroundColor: 'var(--sage-soft)',
                  color: 'var(--sage-primary)',
                }}
              >
                <i className="bi bi-check-lg fs-5" />
              </span>
              <div>
                <div className="small text-secondary-theme">Completed today</div>
                <div className="fw-bold fs-4 lh-sm">
                  {accomplishments.completedToday}
                </div>
              </div>
            </div>
          </Link>
        </div>

        <div className="col-md-4">
          <Link to="/tasks?filter=at-risk" className="kpi-link h-100">
            <div className="d-flex align-items-center gap-3">
              <span
                className="d-inline-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                style={{
                  width: '46px',
                  height: '46px',
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--status-warning)',
                }}
              >
                <i className="bi bi-exclamation-triangle fs-5" />
              </span>
              <div>
                <div className="small text-secondary-theme">At risk</div>
                <div className="fw-bold fs-4 lh-sm">{summary.atRiskCount}</div>
              </div>
            </div>
          </Link>
        </div>
      </div>

      {/* Lower Two-Column Grid: Today's tasks & Upcoming deadlines */}
      <div className="row g-4">
        <div className="col-lg-7">
          <div className="surface-card p-0 overflow-hidden h-100">
            <div
              className="d-flex align-items-center justify-content-between px-3 py-3 border-bottom"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <h6 className="fw-bold mb-0">Today&apos;s tasks</h6>
              <Link
                to="/planner#time-finder"
                className="small text-decoration-none text-sage fw-medium"
              >
                Time finder
              </Link>
            </div>

            {summary.totalTasks === 0 ? (
              <div className="p-4 text-center">
                <p className="small text-secondary-theme mb-2">
                  No tasks planned yet. Add your first task to generate a daily schedule.
                </p>
                <button
                  type="button"
                  className="btn btn-accent btn-sm"
                  onClick={onOpenNewTask}
                >
                  + Add task
                </button>
              </div>
            ) : !todayPlan?.isAvailable ? (
              <div className="p-3 small text-secondary-theme">
                Today is marked unavailable in <Link to="/settings">Settings</Link>.
              </div>
            ) : todayPlan.allocations.length === 0 ? (
              <div className="p-3 small text-secondary-theme">
                No tasks scheduled for today. You have{' '}
                {formatDuration(todayPlan.capacityMinutes)} of open capacity.
              </div>
            ) : (
              <div>
                {todayPlan.allocations.map((alloc, idx) => {
                  const fullTask = taskMap.get(alloc.taskId);
                  return (
                    <div
                      key={`${alloc.taskId}-${idx}`}
                      className="list-row d-flex align-items-center justify-content-between gap-2"
                    >
                      <div className="d-flex align-items-center gap-3 min-w-0">
                        <button
                          type="button"
                          className="btn btn-ghost-theme p-0 flex-shrink-0"
                          title="Start focus session"
                          onClick={() => navigate(`/focus?taskId=${alloc.taskId}`)}
                        >
                          <i className="bi bi-circle text-muted-theme fs-6" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-link p-0 text-start fw-medium text-decoration-none text-truncate"
                          style={{ color: 'var(--text-primary)' }}
                          onClick={() => fullTask && onEditTask(fullTask)}
                        >
                          {alloc.title}
                        </button>
                      </div>

                      <span className="duration-pill flex-shrink-0">
                        {formatDuration(alloc.allocatedMinutes)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-5">
          <div className="surface-card p-0 overflow-hidden h-100">
            <div
              className="d-flex align-items-center justify-content-between px-3 py-3 border-bottom"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <h6 className="fw-bold mb-0">Upcoming deadlines</h6>
              <Link
                to="/tasks"
                className="small text-decoration-none text-sage fw-medium"
              >
                View all
              </Link>
            </div>

            {evaluations.length === 0 ? (
              <div className="p-4 text-center small text-secondary-theme">
                No upcoming deadlines.
              </div>
            ) : (
              <div>
                {evaluations.slice(0, 4).map((item) => {
                  const fullTask = taskMap.get(item.taskId);
                  const d = new Date(item.deadline);
                  const dayNum = d.getDate();
                  const monthShort = d.toLocaleDateString('en-IN', { month: 'short' });

                  return (
                    <div
                      key={item.taskId}
                      className="list-row d-flex align-items-center justify-content-between gap-2"
                    >
                      <div className="d-flex align-items-center gap-3 min-w-0">
                        <div className="date-badge-box flex-shrink-0">
                          <div className="fw-bold" style={{ fontSize: '0.95rem' }}>
                            {dayNum}
                          </div>
                          <div style={{ fontSize: '0.7rem' }}>{monthShort}</div>
                        </div>
                        <div className="min-w-0">
                          <button
                            type="button"
                            className="btn btn-link p-0 text-start fw-medium text-decoration-none text-truncate d-block"
                            style={{ color: 'var(--text-primary)', maxWidth: '100%' }}
                            onClick={() => fullTask && onEditTask(fullTask)}
                          >
                            {item.title}
                          </button>
                          <div className="small text-muted-theme">
                            {formatDuration(item.remainingMinutes)} remaining
                          </div>
                        </div>
                      </div>

                      <span className={getRiskBadgeClass(item.riskLevel)}>
                        {item.riskLevel}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
