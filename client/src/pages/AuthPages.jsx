import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { getErrorMessage, getFieldErrors } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Logo, ThemeToggle } from '../components/ui';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(values, mode) {
  const errors = {};
  if (mode === 'register' && values.name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
  if (!EMAIL_RE.test(values.email.trim())) errors.email = 'Enter a valid email';
  if (mode === 'register') {
    if (values.password.length < 8) errors.password = 'Password must be at least 8 characters';
    else if (!/[A-Za-z]/.test(values.password) || !/[0-9]/.test(values.password)) {
      errors.password = 'Use at least one letter and one number';
    }
  } else if (!values.password) {
    errors.password = 'Password is required';
  }
  return errors;
}

// One component renders both Login and Register; `mode` decides which fields appear.
function AuthForm({ mode }) {
  const isRegister = mode === 'register';
  const { login, register, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ name: '', email: location.state?.email || '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // After login, go back to the page the user originally wanted (or the dashboard).
  const redirectTo = location.state?.from?.pathname || '/app';
  if (isAuthenticated) return <Navigate to={redirectTo} replace state={location.state} />;

  const onChange = (e) => {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const clientErrors = validate(values, mode);
    if (Object.keys(clientErrors).length) return setErrors(clientErrors);

    setSubmitting(true);
    try {
      if (isRegister) await register(values);
      else await login({ email: values.email, password: values.password });
      navigate(redirectTo, { replace: true, state: location.state });
    } catch (err) {
      setErrors(getFieldErrors(err));
      setFormError(getErrorMessage(err));
      setSubmitting(false);
    }
    return undefined;
  };

  const input = (name, label, type, autoComplete) => (
    <label className="field">
      <span className="field-label">{label}</span>
      <input
        name={name}
        type={type}
        value={values[name]}
        onChange={onChange}
        autoComplete={autoComplete}
        aria-invalid={Boolean(errors[name])}
      />
      {errors[name] && <span className="field-error">{errors[name]}</span>}
    </label>
  );

  return (
    <div className="auth-page">
      <div className="auth-top">
        <Logo />
        <ThemeToggle />
      </div>
      <div className="auth-card">
        <h1>{isRegister ? 'Create your account' : 'Welcome back'}</h1>
        <p className="muted">{isRegister ? 'Free, and private to your account.' : 'Log in to see your pipeline.'}</p>
        {formError && (
          <div className="alert alert-error" role="alert">
            {formError}
          </div>
        )}
        <form className="form" onSubmit={onSubmit} noValidate>
          {isRegister && input('name', 'Full name', 'text', 'name')}
          {input('email', 'Email', 'email', 'email')}
          {input('password', 'Password', 'password', isRegister ? 'new-password' : 'current-password')}
          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}
          </button>
        </form>
        <p className="auth-switch">
          {isRegister ? 'Already have an account?' : 'New to HireTrack?'}{' '}
          <Link to={isRegister ? '/login' : '/register'} state={location.state}>
            {isRegister ? 'Log in' : 'Create an account'}
          </Link>
        </p>
      </div>
    </div>
  );
}

export const Login = () => <AuthForm mode="login" />;
export const Register = () => <AuthForm mode="register" />;
