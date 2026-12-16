import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckIcon, CloseIcon } from './Icons';
import '../stylesheets/Toast.css';

const ToastContext = createContext({ addToast: () => {} });

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addToast = useCallback(
    (message, variant = 'neutral', duration = 3600) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, variant }]);

      if (duration > 0) {
        window.setTimeout(() => {
          dismissToast(id);
        }, duration);
      }
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div
        className="toast-viewport"
        role="region"
        aria-label="Notifications"
        aria-live="polite"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`toast-item toast-item--${toast.variant}`}
            role="status"
          >
            <span className="toast-item__indicator" aria-hidden="true">
              {toast.variant === 'success' ? (
                <CheckIcon size={14} />
              ) : (
                <span className="toast-item__dot" />
              )}
            </span>
            <span className="toast-item__message">{toast.message}</span>
            <button
              type="button"
              className="toast-item__close"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
            >
              <CloseIcon size={13} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
