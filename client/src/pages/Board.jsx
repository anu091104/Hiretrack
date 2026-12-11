import { useCallback, useEffect, useState } from 'react';
import { CalendarClock, Plus } from 'lucide-react';
import { applicationsApi } from '../api/services';
import { getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import ApplicationModal from '../components/ApplicationModal';
import { ErrorState, PriorityTag, Spinner } from '../components/ui';
import { STATUSES } from '../utils/constants';
import { deadlineLabel } from '../utils/format';

const BOARD_LIMIT = 100; // the API caps one page at 100 items

export default function Board() {
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [dragOver, setDragOver] = useState(null);

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await applicationsApi.list({ limit: BOARD_LIMIT, sort: 'updated' });
      setItems(res.data);
      setTotal(res.pagination.total);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  /**
   * Optimistic update: move the card in the UI immediately, then tell the API.
   * If the API call fails, put the card back and show an error.
   */
  const moveTo = async (id, status) => {
    const card = items.find((a) => a._id === id);
    if (!card || card.status === status) return;

    const previous = items;
    setItems((list) => list.map((a) => (a._id === id ? { ...a, status } : a)));
    try {
      const saved = await applicationsApi.update(id, { status });
      setItems((list) => list.map((a) => (a._id === id ? saved : a)));
    } catch (err) {
      setItems(previous);
      toast.error(`Could not move ${card.company}: ${getErrorMessage(err)}`);
    }
  };

  const onDrop = (e, status) => {
    e.preventDefault();
    setDragOver(null);
    const id = e.dataTransfer.getData('text/plain');
    if (id) moveTo(id, status);
  };

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!items) return <Spinner label="Loading board" />;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Pipeline board</h1>
          <p className="muted">Drag cards between columns, or use the “Move to” menu on each card.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>
          <Plus size={16} /> New application
        </button>
      </div>

      {total > BOARD_LIMIT && (
        <div className="alert alert-info">
          Showing the {BOARD_LIMIT} most recently updated of {total} applications.
        </div>
      )}

      <div className="board">
        {STATUSES.map(({ value, label }) => {
          const column = items.filter((a) => a.status === value);
          return (
            <section
              key={value}
              className={`board-col ${dragOver === value ? 'drag-over' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(value);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setDragOver(null);
              }}
              onDrop={(e) => onDrop(e, value)}
              aria-label={`${label} column`}
            >
              <header className="board-col-head">
                <span className={`legend-dot s-${value}`} />
                <h2>{label}</h2>
                <span className="count">{column.length}</span>
              </header>
              <div className="board-cards">
                {column.map((a) => (
                  <article
                    key={a._id}
                    className="board-card"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', a._id);
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                  >
                    <button type="button" className="board-card-body" onClick={() => setEditing(a)}>
                      <b>{a.company}</b>
                      <span className="muted small">{a.role}</span>
                    </button>
                    <div className="board-card-foot">
                      <PriorityTag priority={a.priority} />
                      {a.deadline && value !== 'offer' && value !== 'rejected' && (
                        <span className="muted small">
                          <CalendarClock size={12} /> {deadlineLabel(a.deadline)}
                        </span>
                      )}
                    </div>
                    <select
                      className="move-select"
                      aria-label={`Move ${a.company} to`}
                      value={a.status}
                      onChange={(e) => moveTo(a._id, e.target.value)}
                    >
                      {STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.value === a.status ? `In: ${s.label}` : `Move to ${s.label}`}
                        </option>
                      ))}
                    </select>
                  </article>
                ))}
                {column.length === 0 && <p className="board-empty">Drop here</p>}
              </div>
            </section>
          );
        })}
      </div>

      <ApplicationModal editing={editing} onClose={() => setEditing(null)} onSaved={load} />
    </div>
  );
}
