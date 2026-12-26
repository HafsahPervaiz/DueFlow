import React, { useMemo } from 'react';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
} from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';
import { formatDateTime, formatDuration } from '../utils/formatters';
import EmptyState from '../components/EmptyState';

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement
);

export default function InsightsPage({ tasks, planner, theme, onOpenNewTask }) {
  const isDark = theme === 'dark';
  const accomplishments = planner?.accomplishments || {
    totalCompleted: 0,
    completedToday: 0,
    completedThisWeek: 0,
    completedThisMonth: 0,
    recentCompleted: [],
    milestones: [],
  };

  const stats = useMemo(() => {
    const all = tasks || [];
    const total = all.length;
    const completed = all.filter((t) => t.status === 'Completed').length;
    const inProgress = all.filter((t) => t.status === 'In Progress').length;
    const pending = all.filter((t) => t.status === 'Pending').length;

    const totalEstimated = all.reduce((s, t) => s + (t.estimatedMinutes || 0), 0);
    const totalCompletedMins = all.reduce(
      (s, t) =>
        s +
        (t.status === 'Completed'
          ? t.estimatedMinutes || 0
          : t.completedMinutes || 0),
      0
    );

    const categories = ['Academic', 'Internship', 'Work', 'Personal', 'Other'];
    const categoryHours = categories.map((cat) => {
      const mins = all
        .filter((t) => t.category === cat && t.status !== 'Completed')
        .reduce(
          (s, t) =>
            s + Math.max(0, (t.estimatedMinutes || 0) - (t.completedMinutes || 0)),
          0
        );
      return Number((mins / 60).toFixed(2));
    });

    return {
      total,
      completed,
      inProgress,
      pending,
      completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
      totalEstimated,
      totalCompletedMins,
      categories,
      categoryHours,
    };
  }, [tasks]);

  if (stats.total === 0) {
    return (
      <div className="surface-card">
        <EmptyState
          icon="bi-bar-chart"
          title="No insights to show yet"
          description="Add tasks and record progress to track your completion milestones and category workload."
          actionLabel="Create Task"
          onAction={onOpenNewTask}
        />
      </div>
    );
  }

  const labelColor = isDark ? '#B4B0A6' : '#666156';
  const gridColor = isDark ? '#323932' : '#E6DDD0';

  const statusChartData = {
    labels: ['Completed', 'In Progress', 'Pending'],
    datasets: [
      {
        data: [stats.completed, stats.inProgress, stats.pending],
        backgroundColor: isDark
          ? ['#8AA678', '#E09662', '#5A6158']
          : ['#4B5E3C', '#D9824C', '#B8B0A4'],
        borderWidth: 0,
      },
    ],
  };

  const categoryChartData = {
    labels: stats.categories,
    datasets: [
      {
        label: 'Remaining Hours',
        data: stats.categoryHours,
        backgroundColor: isDark ? '#8AA678' : '#4B5E3C',
        borderRadius: 6,
      },
    ],
  };

  return (
    <div className="d-flex flex-column gap-4">
      {/* Accomplishments Summary */}
      <div className="row g-3">
        <div className="col-6 col-lg-3">
          <div className="surface-card h-100">
            <div className="text-secondary-theme small">Completed Today</div>
            <div className="fs-4 fw-bold mt-1">{accomplishments.completedToday}</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="surface-card h-100">
            <div className="text-secondary-theme small">This Week</div>
            <div className="fs-4 fw-bold mt-1">{accomplishments.completedThisWeek}</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="surface-card h-100">
            <div className="text-secondary-theme small">This Month</div>
            <div className="fs-4 fw-bold mt-1">{accomplishments.completedThisMonth}</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="surface-card h-100">
            <div className="text-secondary-theme small">Logged Effort</div>
            <div className="fs-4 fw-bold mt-1">
              {formatDuration(stats.totalCompletedMins)}
            </div>
            <div className="small text-muted-theme">
              of {formatDuration(stats.totalEstimated)} ({stats.completionRate}%)
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="row g-4">
        <div className="col-lg-5">
          <div className="surface-card h-100">
            <h6 className="fw-semibold mb-3">Task Status</h6>
            <div style={{ maxWidth: '250px', margin: '0 auto' }}>
              <Doughnut
                data={statusChartData}
                options={{
                  plugins: {
                    legend: {
                      position: 'bottom',
                      labels: { color: labelColor, boxWidth: 12, padding: 14 },
                    },
                  },
                }}
              />
            </div>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="surface-card h-100">
            <h6 className="fw-semibold mb-3">Remaining Workload by Category (Hours)</h6>
            <Bar
              data={categoryChartData}
              options={{
                responsive: true,
                plugins: { legend: { display: false } },
                scales: {
                  x: {
                    ticks: { color: labelColor },
                    grid: { display: false },
                  },
                  y: {
                    beginAtZero: true,
                    ticks: { color: labelColor },
                    grid: { color: gridColor },
                  },
                },
              }}
            />
          </div>
        </div>
      </div>

      {/* Milestones & Recent Completions */}
      <div className="row g-4">
        <div className="col-lg-6">
          <div className="surface-card h-100">
            <h6 className="fw-semibold mb-3">Milestones</h6>
            <div className="row g-2">
              {accomplishments.milestones.map((m) => (
                <div key={m.id} className="col-sm-6">
                  <div
                    className="subtle-panel p-2 px-3 d-flex align-items-center gap-2 h-100"
                    style={{ opacity: m.earned ? 1 : 0.55 }}
                  >
                    <i
                      className={`bi ${
                        m.earned
                          ? 'bi-award-fill text-accent'
                          : 'bi-lock text-muted-theme'
                      } fs-5`}
                    />
                    <div>
                      <div className="small fw-semibold">{m.label}</div>
                      <div className="text-muted-theme" style={{ fontSize: '0.73rem' }}>
                        {m.description}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="surface-card p-0 overflow-hidden h-100">
            <div
              className="px-3 py-3 border-bottom"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <h6 className="fw-semibold mb-0">Recent Completions</h6>
            </div>
            {accomplishments.recentCompleted.length === 0 ? (
              <div className="p-3 small text-secondary-theme">
                Complete a task to see it in your recent history.
              </div>
            ) : (
              <div>
                {accomplishments.recentCompleted.map((item) => (
                  <div
                    key={item.taskId}
                    className="list-row d-flex align-items-center justify-content-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="small fw-medium text-truncate">{item.title}</div>
                      <div className="text-muted-theme" style={{ fontSize: '0.75rem' }}>
                        {item.category} • {formatDateTime(item.completedAt)}
                      </div>
                    </div>
                    <span className="risk-badge risk-safe flex-shrink-0">
                      {formatDuration(item.estimatedMinutes)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
