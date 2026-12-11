import { useState } from 'react';
import { getErrorMessage, getFieldErrors } from '../api/client';
import { JOB_TYPES, PRIORITIES, STATUSES, WORK_MODES } from '../utils/constants';
import { toInputDate } from '../utils/format';
import validateApplication from '../utils/validateApplication';

const EMPTY = {
  company: '',
  role: '',
  status: 'wishlist',
  priority: 'medium',
  jobType: 'internship',
  workMode: 'remote',
  location: '',
  stipend: '',
  jobUrl: '',
  appliedDate: '',
  deadline: '',
  notes: '',
};

// Converts an application from the API into form values (dates -> YYYY-MM-DD strings).
function toFormValues(initial) {
  const values = { ...EMPTY };
  Object.keys(EMPTY).forEach((key) => {
    if (initial?.[key] !== undefined && initial[key] !== null) values[key] = initial[key];
  });
  values.appliedDate = toInputDate(initial?.appliedDate);
  values.deadline = toInputDate(initial?.deadline);
  return values;
}

/**
 * Create / edit form. The parent passes `onSubmit(values)` which calls the API.
 * Errors are shown in two layers: instant client checks, then server validation errors.
 */
export default function ApplicationForm({ initial, onSubmit, onCancel, submitLabel = 'Save' }) {
  const [values, setValues] = useState(() => toFormValues(initial));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const clientErrors = validateApplication(values);
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        ...values,
        company: values.company.trim(),
        role: values.role.trim(),
        jobUrl: values.jobUrl.trim(),
        appliedDate: values.appliedDate || null,
        deadline: values.deadline || null,
      });
    } catch (err) {
      setErrors(getFieldErrors(err));
      setFormError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  const field = (name, label, props = {}) => (
    <label className={`field ${props.wide ? 'field-wide' : ''}`}>
      <span className="field-label">
        {label}
        {props.required && <span className="req"> *</span>}
      </span>
      <input
        name={name}
        value={values[name]}
        onChange={handleChange}
        aria-invalid={Boolean(errors[name])}
        type={props.type || 'text'}
        placeholder={props.placeholder}
        maxLength={props.maxLength}
      />
      {errors[name] && <span className="field-error">{errors[name]}</span>}
    </label>
  );

  const select = (name, label, options) => (
    <label className="field">
      <span className="field-label">{label}</span>
      <select name={name} value={values[name]} onChange={handleChange}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {errors[name] && <span className="field-error">{errors[name]}</span>}
    </label>
  );

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {formError && (
        <div className="alert alert-error" role="alert">
          {formError}
        </div>
      )}
      <div className="form-grid">
        {field('company', 'Company', { required: true, placeholder: 'e.g. Nimbus Labs', maxLength: 100 })}
        {field('role', 'Role', { required: true, placeholder: 'e.g. Software Developer Intern', maxLength: 100 })}
        {select('status', 'Status', STATUSES)}
        {select('priority', 'Priority', PRIORITIES)}
        {select('jobType', 'Job type', JOB_TYPES)}
        {select('workMode', 'Work mode', WORK_MODES)}
        {field('location', 'Location', { placeholder: 'e.g. Bangalore', maxLength: 100 })}
        {field('stipend', 'Stipend / salary', { placeholder: 'e.g. ₹25,000/month', maxLength: 50 })}
        {field('appliedDate', 'Applied on', { type: 'date' })}
        {field('deadline', 'Deadline', { type: 'date' })}
        {field('jobUrl', 'Job link', { type: 'url', placeholder: 'https://…', wide: true })}
        <label className="field field-wide">
          <span className="field-label">Notes</span>
          <textarea
            name="notes"
            rows={3}
            value={values.notes}
            onChange={handleChange}
            maxLength={2000}
            placeholder="Interview rounds, contacts, things to prepare…"
            aria-invalid={Boolean(errors.notes)}
          />
          <span className="field-hint">{values.notes.length}/2000</span>
          {errors.notes && <span className="field-error">{errors.notes}</span>}
        </label>
      </div>
      <div className="modal-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
