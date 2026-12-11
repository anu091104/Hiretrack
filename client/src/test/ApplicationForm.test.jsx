import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ApplicationForm from '../components/ApplicationForm';

describe('ApplicationForm', () => {
  it('shows errors and does not submit when required fields are empty', async () => {
    const onSubmit = vi.fn();
    render(<ApplicationForm onSubmit={onSubmit} onCancel={() => {}} />);

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByText('Company is required')).toBeInTheDocument();
    expect(screen.getByText('Role is required')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits trimmed values with empty dates sent as null', async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    render(<ApplicationForm onSubmit={onSubmit} onCancel={() => {}} />);

    await userEvent.type(screen.getByLabelText(/Company/), '  Acme  ');
    await userEvent.type(screen.getByLabelText(/Role/), 'SDE Intern');
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'applied');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        company: 'Acme',
        role: 'SDE Intern',
        status: 'applied',
        appliedDate: null,
        deadline: null,
      }),
    );
  });

  it('shows server validation errors next to the right field', async () => {
    const serverError = {
      response: { data: { message: 'Validation failed', details: [{ field: 'company', message: 'Too long' }] } },
    };
    const onSubmit = vi.fn().mockRejectedValue(serverError);
    render(<ApplicationForm onSubmit={onSubmit} onCancel={() => {}} />);

    await userEvent.type(screen.getByLabelText(/Company/), 'Acme');
    await userEvent.type(screen.getByLabelText(/Role/), 'Dev');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Validation failed')).toBeInTheDocument();
    expect(screen.getByText('Too long')).toBeInTheDocument();
  });

  it('prefills values when editing', () => {
    render(
      <ApplicationForm
        initial={{ company: 'Globex', role: 'Data Intern', deadline: '2026-12-20T12:00:00.000Z' }}
        onSubmit={() => {}}
        onCancel={() => {}}
      />,
    );
    expect(screen.getByLabelText(/Company/)).toHaveValue('Globex');
    expect(screen.getByLabelText('Deadline')).toHaveValue('2026-12-20');
  });
});
