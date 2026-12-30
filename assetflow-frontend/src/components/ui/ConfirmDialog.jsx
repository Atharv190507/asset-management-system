import { X } from 'lucide-react';

export function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', busy = false, onCancel, onConfirm }) {
  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="alertdialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel();
      }}
    >
      <div className="modal">
        <div className="modal__header">
          <h3 className="modal__title">{title}</h3>
          <button type="button" className="icon-btn" onClick={onCancel} disabled={busy} aria-label="Cancel">
            <X size={15} />
          </button>
        </div>
        <div className="modal__body">{message}</div>
        <div className="modal__footer">
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={busy}>
            {busy ? 'Deleting…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
