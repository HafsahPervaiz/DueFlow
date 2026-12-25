import React from 'react';

export default function ToastBanner({ toast, onDismiss }) {
  if (!toast) return null;

  const isError = toast.type === 'error';

  return (
    <div
      className="position-fixed bottom-0 end-0 p-3"
      style={{ zIndex: 1080, maxWidth: '380px' }}
    >
      <div
        className={`surface-card d-flex align-items-start gap-2 shadow-lg ${
          isError ? 'border-danger' : 'border-success'
        }`}
        role="alert"
      >
        <i
          className={`bi ${
            isError
              ? 'bi-exclamation-triangle-fill text-danger'
              : 'bi-check-circle-fill text-success'
          } mt-1`}
        />
        <div className="flex-grow-1 small">{toast.message}</div>
        <button
          type="button"
          className="btn-close btn-sm"
          aria-label="Close notification"
          onClick={onDismiss}
        />
      </div>
    </div>
  );
}
