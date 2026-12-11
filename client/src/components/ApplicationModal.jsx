import Modal from './Modal';
import ApplicationForm from './ApplicationForm';
import { applicationsApi } from '../api/services';
import { useToast } from '../context/ToastContext';

/**
 * Create/edit dialog used by the Dashboard, Applications and Board pages.
 * - editing = null/undefined  -> closed
 * - editing = {} or prefilled -> create mode
 * - editing = { _id, ... }    -> edit mode
 */
export default function ApplicationModal({ editing, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(editing?._id);

  const handleSubmit = async (values) => {
    const saved = isEdit ? await applicationsApi.update(editing._id, values) : await applicationsApi.create(values);
    toast.success(isEdit ? 'Application updated' : 'Application added');
    onSaved?.(saved);
    onClose();
  };

  return (
    <Modal open={Boolean(editing)} title={isEdit ? 'Edit application' : 'New application'} onClose={onClose} size="lg">
      {editing && (
        <ApplicationForm
          key={editing._id || 'new'}
          initial={editing}
          onSubmit={handleSubmit}
          onCancel={onClose}
          submitLabel={isEdit ? 'Save changes' : 'Add application'}
        />
      )}
    </Modal>
  );
}
