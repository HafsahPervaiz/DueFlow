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

export default function InsightsPage({ tasks, planner, onOpenNewTask }) {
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
      <div className="d-flex flex-column gap-4">
        <div>
          <h4 className="fw-bold mb-1">Productivity Insights</h4>
          <p className="text-muted-theme small mb-0">
            Real metrics calculated from your recorded tasks and progress.
          </p>
        </div>
        <div className="surface-card">
          <EmptyState
            title="Not enough data for insights yet"
            description="Create tasks and record progress to see your completion rate, category workload distribution, and effort summary."
            actionLabel="Create Task"
            onAction={onOpenNewTask}
          />
        </div>
      </div>
    );
  }

  const statusChartData = {
    labels: ['Completed', 'In Progress', 'Pending'],
    datasets: [
      {
        data: [stats.completed, stats.inProgress, stats.pending],
        backgroundColor: ['#087F78', '#3B82F6', '#94A3B8'],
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
        backgroundColor: '#087F78',
        borderRadius: 6,
      },
    ],
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div>
        <h4 className="fw-bold mb-1">Productivity Insights</h4>
        <p className="text-muted-theme small mb-0">
          Real-time summary of task completion, remaining category workload, and effort.
        </p>
      </div>

      <div className="row g-3">
        <div className="col-md-4">
          <div className="surface-card h-100">
            <div className="text-muted-theme small">Completion Rate</div>
            <div className="fs-3 fw-bold mt-1">{stats.completionRate}%</div>
            <div className="small text-secondary-theme">
              {stats.completed} of {stats.total} tasks completed
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="surface-card h-100">
            <div className="text-muted-theme small">Recorded Effort</div>
            <div className="fs-3 fw-bold mt-1">
              {formatDuration(stats.totalCompletedMins)}
            </div>
            <div className="small text-secondary-theme">
              out of {formatDuration(stats.totalEstimated)} total estimated
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="surface-card h-100">
            <div className="text-muted-theme small">Overdue Tasks</div>
            <div
              className={`fs-3 fw-bold mt-1 ${
                (planner?.summary?.overdueCount || 0) > 0
                  ? 'text-danger'
                  : 'text-success'
              }`}
            >
              {planner?.summary?.overdueCount || 0}
            </div>
            <div className="small text-secondary-theme">
              {planner?.summary?.atRiskCount || 0} total tasks needing attention
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-5">
          <div className="surface-card h-100">
            <h6 className="fw-bold mb-3">Task Status Breakdown</h6>
            <div style={{ maxWidth: '280px', margin: '0 auto' }}>
              <Doughnut
                data={statusChartData}
                options={{
                  plugins: { legend: { position: 'bottom' } },
                }}
              />
            </div>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="surface-card h-100">
            <h6 className="fw-bold mb-3">Remaining Workload by Category (Hours)</h6>
            <Bar
              data={categoryChartData}
              options={{
                responsive: true,
                plugins: { legend: { display: false } },
                scales: {
                  y: { beginAtZero: true },
                },
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
