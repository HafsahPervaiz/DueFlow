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
import { formatDuration } from '../utils/formatters';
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
          icon="bi-bar-chart-line"
          title="No insights to show yet"
          description="Add tasks and log progress to see your completion breakdown and remaining workload by category."
          actionLabel="Create Task"
          onAction={onOpenNewTask}
        />
      </div>
    );
  }

  const labelColor = isDark ? '#A7B2C3' : '#64748B';
  const gridColor = isDark ? '#323C4A' : '#E2E6EB';

  const statusChartData = {
    labels: ['Completed', 'In Progress', 'Pending'],
    datasets: [
      {
        data: [stats.completed, stats.inProgress, stats.pending],
        backgroundColor: isDark
          ? ['#72C7A5', '#83ADE5', '#64748B']
          : ['#32836B', '#426FA8', '#94A3B8'],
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
        backgroundColor: isDark ? '#83ADE5' : '#426FA8',
        borderRadius: 6,
      },
    ],
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-md-4">
          <div className="surface-card h-100">
            <div className="text-secondary-theme small">Completion Rate</div>
            <div className="fs-4 fw-semibold mt-1">{stats.completionRate}%</div>
            <div className="small text-muted-theme">
              {stats.completed} of {stats.total} tasks finished
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="surface-card h-100">
            <div className="text-secondary-theme small">Logged Effort</div>
            <div className="fs-4 fw-semibold mt-1">
              {formatDuration(stats.totalCompletedMins)}
            </div>
            <div className="small text-muted-theme">
              of {formatDuration(stats.totalEstimated)} estimated
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="surface-card h-100">
            <div className="text-secondary-theme small">Needs Attention</div>
            <div
              className={`fs-4 fw-semibold mt-1 ${
                (planner?.summary?.atRiskCount || 0) > 0
                  ? 'text-status-danger'
                  : 'text-status-success'
              }`}
            >
              {planner?.summary?.atRiskCount || 0}
            </div>
            <div className="small text-muted-theme">
              {planner?.summary?.overdueCount || 0} overdue tasks
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-5">
          <div className="surface-card h-100">
            <h6 className="fw-semibold mb-3">Task Status</h6>
            <div style={{ maxWidth: '260px', margin: '0 auto' }}>
              <Doughnut
                data={statusChartData}
                options={{
                  plugins: {
                    legend: {
                      position: 'bottom',
                      labels: { color: labelColor, boxWidth: 12, padding: 16 },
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
    </div>
  );
}
