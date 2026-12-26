import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';

const PRIMARY_NAV = [
  { to: '/', label: 'Dashboard', icon: 'bi-house-door' },
  { to: '/tasks', label: 'Tasks', icon: 'bi-check2-square' },
  { to: '/planner', label: 'Weekly planner', icon: 'bi-calendar3' },
  { to: '/focus', label: 'Focus mode', icon: 'bi-bullseye' },
  { to: '/insights', label: 'Insights', icon: 'bi-bar-chart' },
];

function getInitials(firstName, lastName) {
  const f = (firstName || '').trim()[0] || '';
  const l = (lastName || '').trim()[0] || '';
  return (f + l || 'U').toUpperCase();
}

export default function Sidebar({
  user,
  mobileOpen,
  onToggleMobile,
  onCloseMobile,
  onLogout,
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
            <circle cx="16" cy="16" r="11" stroke="#FAF6F0" strokeWidth="2.2" />
            <path
              d="M16 10.5V16L19.8 18.8"
              stroke="#FAF6F0"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {!collapsed && (
            <span className="fw-semibold fs-5 text-truncate" style={{ color: 'var(--text-sidebar)' }}>
              DueFlow
            </span>
          )}
        </div>

        <button
          type="button"
          className="btn btn-sm p-1 d-none d-lg-inline-flex border-0"
          style={{ color: 'var(--text-sidebar-muted)' }}
          onClick={() => setCollapsed((c) => !c)}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <i className={`bi ${collapsed ? 'bi-chevron-right' : 'bi-layout-sidebar'}`} />
        </button>

        <button
          type="button"
          className="btn btn-sm p-1 d-lg-none border-0"
          style={{ color: 'var(--text-sidebar)' }}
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

        <div className="sidebar-footer">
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

          <div className="d-flex align-items-center justify-content-between gap-2 px-2 py-2 mt-1">
            <div className="d-flex align-items-center gap-2 min-w-0">
              <span className="profile-avatar">
                {getInitials(user?.firstName, user?.lastName)}
              </span>
              {!collapsed && (
                <span className="small fw-medium text-truncate" style={{ color: 'var(--text-sidebar)' }}>
                  {user?.firstName}
                </span>
              )}
            </div>
            {!collapsed && (
              <button
                type="button"
                className="btn btn-sm p-1 border-0"
                style={{ color: 'var(--text-sidebar-muted)' }}
                onClick={onLogout}
                title="Sign out"
                aria-label="Sign out"
              >
                <i className="bi bi-box-arrow-right" />
              </button>
            )}
          </div>
        </div>
      </nav>
    </aside>
  );
}
