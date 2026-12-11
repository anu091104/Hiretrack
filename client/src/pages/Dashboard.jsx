import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, Inbox, Plus } from 'lucide-react';
import { applicationsApi } from '../api/services';
import { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import ApplicationModal from '../components/ApplicationModal';
import { EmptyState, ErrorState, PriorityTag, Spinner, StatusBadge } from '../components/ui';
import { STATUSES } from '../utils/constants';
import { daysUntil, deadlineLabel, formatDate } from '../utils/format';

function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    setError('');
    try {
      setStats(await applicationsApi.stats());
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!stats) return <Spinner label="Loading dashboard" />;

  const firstName = user?.name?.split(' ')[0];
  const dueCount = stats.upcomingDeadlines.length;
  const cells = [
    { label: 'Total', value: stats.total, hint: 'Every application, including wishlist' },
    { label: 'Active', value: stats.active, hint: 'Sent and still waiting on a result' },
    { label: 'Interviews', value: stats.byStatus.interview, hint: 'Currently in an interview round' },
    { label: 'Offers', value: stats.byStatus.offer, hint: 'Offers received' },
    { label: 'Response rate', value: `${stats.responseRate}%`, hint: 'Sent applications that got any reply' },
  ];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>
            {greeting()}, {firstName}
          </h1>
          <p className="muted">
            {stats.total === 0
              ? 'Add your first role to start your pipeline.'
              : `${stats.total} applications · ${dueCount === 0 ? 'nothing due' : `${dueCount} due`} this week`}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>
          <Plus size={15} /> New application
        </button>
      </div>

      {stats.total === 0 ? (
        <div className="panel">
          <EmptyState
            icon={<Inbox size={20} />}
            title="No applications yet"
            text="Add a role you have applied to, or one you plan to. It will show up here with its deadline."
            action={
              <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>
                <Plus size={15} /> Add application
              </button>
            }
          />
        </div>
      ) : (
        <>
          <div className="stat-strip">
            {cells.map(({ label, value, hint }) => (
              <div key={label} className="stat-cell" title={hint}>
                <span className="stat-label">{label}</span>
                <strong className="stat-value">{value}</strong>
              </div>
            ))}
          </div>

          <div className="panel">
            <div className="panel-head">
              <h2>Pipeline</h2>
              <Link to="/app/board" className="link">
                Open board
              </Link>
            </div>
            <div className="pipeline-bar" role="img" aria-label="Applications by status">
              {STATUSES.map(({ value }) =>
                stats.byStatus[value] ? (
                  <i
                    key={value}
                    className={`s-${value}`}
                    style={{ flexGrow: stats.byStatus[value] }}
                    title={`${value}: ${stats.byStatus[value]}`}
                  />
                ) : null,
              )}
            </div>
            <ul className="pipeline-legend">
              {STATUSES.map(({ value, label }) => (
                <li key={value}>
                  <span className={`legend-dot s-${value}`} />
                  {label}
                  <b>{stats.byStatus[value]}</b>
                </li>
              ))}
            </ul>
          </div>

          <div className="two-col">
            <div className="panel">
              <div className="panel-head">
                <h2>
                  <CalendarClock size={15} /> Due this week
                </h2>
              </div>
              {dueCount === 0 ? (
                <p className="muted small">Nothing due in the next 7 days.</p>
              ) : (
                <ul className="mini-list">
                  {stats.upcomingDeadlines.map((a) => (
                    <li key={a._id}>
                      <div>
                        <b>{a.company}</b>
                        <span className="muted small">{a.role}</span>
                      </div>
                      <div className="mini-right">
                        <PriorityTag priority={a.priority} />
                        <span className={`due ${daysUntil(a.deadline) <= 2 ? 'due-urgent' : ''}`}>
                          {deadlineLabel(a.deadline)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="panel">
              <div className="panel-head">
                <h2>Recently updated</h2>
                <Link to="/app/applications" className="link">
                  View all
                </Link>
              </div>
              <ul className="mini-list">
                {stats.recent.map((a) => (
                  <li key={a._id}>
                    <div>
                      <b>{a.company}</b>
                      <span className="muted small">{a.role}</span>
                    </div>
                    <div className="mini-right">
                      <StatusBadge status={a.status} />
                      <span className="muted small nowrap">{formatDate(a.updatedAt)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </>
      )}

      <ApplicationModal editing={editing} onClose={() => setEditing(null)} onSaved={load} />
    </div>
  );
}
