import React from 'react';

export default function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}) {
  return (
    <div className="text-center py-5 px-3">
      <svg
        width="64"
        height="64"
        viewBox="0 0 64 64"
        fill="none"
        className="mb-3"
        aria-hidden="true"
      >
        <circle cx="32" cy="32" r="30" fill="var(--accent-soft)" />
        <rect
          x="20"
          y="18"
          width="24"
          height="28"
          rx="4"
          stroke="var(--accent-primary)"
          strokeWidth="2.2"
        />
        <path
          d="M26 27H38M26 33H38M26 39H33"
          stroke="var(--accent-primary)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      <h6 className="fw-semibold mb-1">{title}</h6>
      <p className="text-muted-theme small mb-3 mx-auto" style={{ maxWidth: '380px' }}>
        {description}
      </p>
      {actionLabel && onAction && (
        <button type="button" className="btn btn-teal btn-sm" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
