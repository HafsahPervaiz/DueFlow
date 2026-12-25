import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';

const PRIMARY_NAV = [
  { to: '/', label: 'Dashboard', icon: 'bi-grid' },
  { to: '/tasks', label: 'Tasks', icon: 'bi-check2-square' },
  { to: '/planner', label: 'Weekly Planner', icon: 'bi-calendar3-week' },
  { to: '/focus', label: 'Focus Mode', icon: 'bi-stopwatch' },
  { to: '/insights', label: 'Insights', icon: 'bi-bar-chart-line' },
];

function getInitials(name) {
  const parts = (name || 'User').trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0][0] || 'U').toUpperCase();
}

export default function Sidebar({
  displayName,
  mobileOpen,
  onToggleMobile,
  onCloseMobile,
}) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside className={`app-sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-brand">
        <div className="d-flex align-items-center gap-2 overflow-hidden">
          <svg
            width="28"
            height="28"
            viewBox="0 0 32 32"
            fill="none"
            className="flex-shrink-0"
            aria-hidden="true"
          >
            <rect width="32" height="32" rx="8" fill="var(--accent-primary)" />
            <circle cx="16" cy="16" r="8.5" stroke="#FFFFFF" strokeWidth="2.2" />
            <path
              d="M16 11.5V16L19 18.5"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {!collapsed && (
            <div className="text-truncate">
              <div className="fw-bold lh-1" style={{ fontSize: '1.05rem' }}>
                DueFlow
              </div>
              <small
                className="text-muted-theme d-block text-truncate"
                style={{ fontSize: '0.7rem' }}
              >
                Deadline &amp; Workload Planner
              </small>
            </div>
          )}
        </div>

        <button
          type="button"
          className="btn btn-ghost-theme btn-sm p-1 d-none d-lg-inline-flex"
          onClick={() => setCollapsed((c) => !c)}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <i
            className={`bi ${
              collapsed ? 'bi-chevron-right' : 'bi-layout-sidebar'
            }`}
          />
        </button>

        <button
          type="button"
          className="btn btn-ghost-theme btn-sm p-1 d-lg-none"
          onClick={onToggleMobile}
          aria-label="Toggle navigation"
        >
          <i className={`bi ${mobileOpen ? 'bi-x-lg' : 'bi-list'} fs-5`} />
        </button>
      </div>

      <nav
        className={`flex-column flex-grow-1 ${
          mobileOpen ? 'd-flex mt-3' : 'd-none d-lg-flex'
        }`}
      >
        <div className="flex-grow-1">
          {PRIMARY_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={onCloseMobile}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                `nav-link-item ${isActive ? 'active' : ''}`
              }
            >
              <i className={`bi ${item.icon}`} />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </div>

        <div className="pt-2 mt-2 border-top" style={{ borderColor: 'var(--border-color)' }}>
          <NavLink
            to="/settings"
            onClick={onCloseMobile}
            title={collapsed ? 'Settings' : undefined}
            className={({ isActive }) =>
              `nav-link-item ${isActive ? 'active' : ''}`
            }
          >
            <i className="bi bi-gear" />
            {!collapsed && <span>Settings</span>}
          </NavLink>
        </div>
      </nav>

      <div className="sidebar-profile d-none d-lg-flex align-items-center gap-2 px-1">
        <span className="profile-avatar">{getInitials(displayName)}</span>
        {!collapsed && (
          <div className="text-truncate">
            <div className="small fw-semibold text-truncate">
              {displayName || 'Personal Planner'}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
