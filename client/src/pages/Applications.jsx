import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ExternalLink, Inbox, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { applicationsApi } from '../api/services';
import { getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import useDebounce from '../hooks/useDebounce';
import ApplicationModal from '../components/ApplicationModal';
import { ConfirmDialog } from '../components/Modal';
import { EmptyState, ErrorState, PriorityTag, Spinner, StatusBadge } from '../components/ui';
import { PRIORITIES, SORTS, STATUSES } from '../utils/constants';
import { daysUntil, deadlineLabel, formatDate } from '../utils/format';

const PAGE_SIZE = 8;

export default function Applications() {
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [filters, setFilters] = useState({ search: '', status: '', priority: '', sort: 'updated' });
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null); // { data, pagination }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const search = useDebounce(filters.search);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    // If the user types fast, older responses may arrive late. Only the newest request may update the UI.
    const id = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: PAGE_SIZE, sort: filters.sort };
      if (search.trim()) params.search = search.trim();
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      const data = await applicationsApi.list(params);
      if (id === requestId.current) setResult(data);
    } catch (err) {
      if (id === requestId.current) setError(getErrorMessage(err));
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [page, search, filters.status, filters.priority, filters.sort]);

  useEffect(() => {
    load();
  }, [load]);

  // Coming from the landing-page quick add: open the form prefilled, then clear the router state.
  useEffect(() => {
    const quickAdd = location.state?.quickAdd;
    if (quickAdd) {
      setEditing({ ...quickAdd });
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location, navigate]);

  const updateFilter = (name, value) => {
    setFilters((f) => ({ ...f, [name]: value }));
    setPage(1); // a new filter always starts from the first page
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await applicationsApi.remove(deleting._id);
      toast.success(`Deleted ${deleting.company}`);
      setDeleting(null);
      // If we deleted the last item on this page, step back one page.
      if (result.data.length === 1 && page > 1) setPage((p) => p - 1);
      else load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const hasFilters = filters.search || filters.status || filters.priority;
  const { data: items = [], pagination } = result || {};

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Applications</h1>
          <p className="muted">{pagination ? `${pagination.total} total` : ' '}</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>
          <Plus size={16} /> New application
        </button>
      </div>

      <div className="toolbar">
        <label className="search-input">
          <Search size={16} />
          <span className="sr-only">Search</span>
          <input
            type="search"
            placeholder="Search company, role or location"
            value={filters.search}
            onChange={(e) => updateFilter('search', e.target.value)}
          />
        </label>
        <select
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) => updateFilter('status', e.target.value)}
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by priority"
          value={filters.priority}
          onChange={(e) => updateFilter('priority', e.target.value)}
        >
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
        <select aria-label="Sort" value={filters.sort} onChange={(e) => updateFilter('sort', e.target.value)}>
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      <div className="panel panel-flush">
        {error && <ErrorState message={error} onRetry={load} />}
        {!error && !result && <Spinner />}
        {!error && result && items.length === 0 && (
          <EmptyState
            icon={<Inbox size={28} />}
            title={hasFilters ? 'No matches' : 'No applications yet'}
            text={
              hasFilters ? 'Try a different search or clear the filters.' : 'Add the first role you are interested in.'
            }
            action={
              hasFilters ? (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setFilters((f) => ({ ...f, search: '', status: '', priority: '' }));
                    setPage(1);
                  }}
                >
                  Clear filters
                </button>
              ) : (
                <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>
                  <Plus size={16} /> New application
                </button>
              )
            }
          />
        )}
        {!error && items.length > 0 && (
          <div className={`table-wrap ${loading ? 'is-loading' : ''}`}>
            <table className="table">
              <thead>
                <tr>
                  <th>Company & role</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Applied</th>
                  <th>Deadline</th>
                  <th className="sr-only-th">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((a) => {
                  const days = daysUntil(a.deadline);
                  const closed = a.status === 'offer' || a.status === 'rejected';
                  return (
                    <tr key={a._id}>
                      <td data-label="Company">
                        <div className="cell-main">
                          <b>{a.company}</b>
                          {a.jobUrl && (
                            <a
                              href={a.jobUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="icon-link"
                              aria-label="Open job post"
                            >
                              <ExternalLink size={13} />
                            </a>
                          )}
                        </div>
                        <span className="muted small">
                          {a.role}
                          {a.location ? ` · ${a.location}` : ''}
                        </span>
                      </td>
                      <td data-label="Status">
                        <StatusBadge status={a.status} />
                      </td>
                      <td data-label="Priority">
                        <PriorityTag priority={a.priority} />
                      </td>
                      <td data-label="Applied">{formatDate(a.appliedDate)}</td>
                      <td data-label="Deadline">
                        {a.deadline ? (
                          <>
                            {formatDate(a.deadline)}
                            {!closed && days !== null && days >= 0 && days <= 7 && (
                              <span className={`due ${days <= 2 ? 'due-urgent' : ''}`}>
                                {deadlineLabel(a.deadline)}
                              </span>
                            )}
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="row-actions">
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => setEditing(a)}
                          aria-label={`Edit ${a.company}`}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn-danger"
                          onClick={() => setDeleting(a)}
                          aria-label={`Delete ${a.company}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="pagination">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            <ChevronLeft size={16} /> Prev
          </button>
          <span className="muted small">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next <ChevronRight size={16} />
          </button>
        </div>
      )}

      <ApplicationModal editing={editing} onClose={() => setEditing(null)} onSaved={load} />
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete application?"
        message={deleting ? `This permanently removes ${deleting.role} at ${deleting.company}.` : ''}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
        busy={busy}
      />
    </div>
  );
}
