import React from 'react';
import { NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: 'bi-grid-1x2' },
  { to: '/tasks', label: 'Tasks', icon: 'bi-check2-square' },
  { to: '/planner', label: 'Weekly Planner', icon: 'bi-calendar3-week' },
  { to: '/insights', label: 'Insights', icon: 'bi-bar-chart-line' },
  { to: '/focus', label: 'Focus Mode', icon: 'bi-stopwatch' },
  { to: '/settings', label: 'Availability & Settings', icon: 'bi-sliders' },
];

export default function Sidebar({ mobileOpen, onCloseMobile }) {
  return (
    <aside className="app-sidebar">
      <div className="d-flex align-items-center justify-content-between mb-4 px-2">
        <div className="d-flex align-items-center gap-2">
          <svg
            width="30"
            height="30"
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
          >
            <rect width="32" height="32" rx="8" fill="#087F78" />
            <path
              d="M9 16.5L13.5 21L23 11.5"
              stroke="#FFFFFF"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div>
            <div className="fw-bold fs-5 lh-1 text-white">Cadence</div>
            <small style={{ color: 'var(--text-sidebar-muted)', fontSize: '0.72rem' }}>
              Deadline Conflict Planner
            </small>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-sm text-white d-lg-none"
          onClick={onCloseMobile}
          aria-label="Toggle navigation"
        >
          <i className={`bi ${mobileOpen ? 'bi-x-lg' : 'bi-list'} fs-5`} />
        </button>
      </div>

      <nav className={`flex-column ${mobileOpen ? 'd-flex' : 'd-none d-lg-flex'}`}>
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            onClick={onCloseMobile}
            className={({ isActive }) =>
              `nav-link-item ${isActive ? 'active' : ''}`
            }
          >
            <i className={`bi ${item.icon}`} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto pt-3 px-2 d-none d-lg-block">
        <div
          className="p-2 rounded-3"
          style={{
            backgroundColor: 'rgba(255,255,255,0.06)',
            fontSize: '0.78rem',
            color: 'var(--text-sidebar-muted)',
          }}
        >
          <div className="fw-semibold text-white mb-1">Single-User Mode</div>
          <div>Local time planning with MongoDB persistence.</div>
        </div>
      </div>
    </aside>
  );
}
