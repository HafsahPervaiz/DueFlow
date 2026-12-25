import React from 'react';

export default function EmptyState({
  icon = 'bi-inbox',
  title,
  description,
  actionLabel,
  onAction,
}) {
  return (
    <div className="text-center py-4 px-3">
      <div
        className="d-inline-flex align-items-center justify-content-center rounded-circle mb-2"
        style={{
          width: '44px',
          height: '44px',
          backgroundColor: 'var(--accent-soft)',
          color: 'var(--accent-primary)',
        }}
      >
        <i className={`bi ${icon} fs-5`} />
      </div>
      <h6 className="fw-semibold mb-1">{title}</h6>
      {description && (
        <p
          className="text-muted-theme small mb-3 mx-auto"
          style={{ maxWidth: '380px' }}
        >
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <button type="button" className="btn btn-accent btn-sm" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
