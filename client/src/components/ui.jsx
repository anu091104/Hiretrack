// Small, reusable presentational components.
import { Link } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { STATUS_LABEL } from '../utils/constants';

export function Logo({ to = '/' }) {
  return (
    <Link to={to} className="logo" aria-label="HireTrack home">
      <LogoMark />
      HireTrack
    </Link>
  );
}

// HireTrack mark: three rising bars (an application moving through stages) inside a rounded frame.
export function LogoMark() {
  return (
    <svg className="logo-mark" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="1.25" y="1.25" width="17.5" height="17.5" rx="5" stroke="currentColor" strokeWidth="2.5" />
      <rect x="5.5" y="10.5" width="2" height="4" rx="1" fill="currentColor" />
      <rect x="9" y="8" width="2" height="6.5" rx="1" fill="currentColor" />
      <rect x="12.5" y="5.5" width="2" height="9" rx="1" fill="currentColor" />
    </svg>
  );
}

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggleTheme}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
    >
      {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
    </button>
  );
}

export function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{STATUS_LABEL[status] || status}</span>;
}

export function PriorityTag({ priority }) {
  return (
    <span className={`priority priority-${priority}`}>
      <span className="priority-bars" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      {priority[0].toUpperCase() + priority.slice(1)}
    </span>
  );
}

export function Spinner({ label = 'Loading' }) {
  return (
    <div className="spinner-wrap" role="status">
      <span className="spinner" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function EmptyState({ icon, title, text, action }) {
  return (
    <div className="empty-state">
      {icon && <div className="empty-icon">{icon}</div>}
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="empty-state error-state" role="alert">
      <h3>Something went wrong</h3>
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
