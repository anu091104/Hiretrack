// Client-side checks that mirror the server's Zod schema.
// They give instant feedback; the server still validates everything again.
export default function validateApplication(values) {
  const errors = {};

  if (!values.company?.trim()) errors.company = 'Company is required';
  else if (values.company.trim().length > 100) errors.company = 'Keep it under 100 characters';

  if (!values.role?.trim()) errors.role = 'Role is required';
  else if (values.role.trim().length > 100) errors.role = 'Keep it under 100 characters';

  if (values.jobUrl && !/^https?:\/\/\S+\.\S+/.test(values.jobUrl.trim())) {
    errors.jobUrl = 'Enter a full link starting with http:// or https://';
  }

  if ((values.notes || '').length > 2000) errors.notes = 'Notes can be at most 2000 characters';

  return errors;
}
