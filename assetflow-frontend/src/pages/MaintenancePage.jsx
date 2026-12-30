import { useCallback, useEffect, useState } from 'react';
import { Check, Play, Plus, XCircle } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StatusBadge, formatDate } from '../components/ui/StatusBadge';
import { Drawer } from '../components/ui/Drawer';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import ClickSpark from '../components/reactbits/ClickSpark-JS-CSS/ClickSpark';

const STATUS_OPTIONS = ['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED', 'CANCELLED'];
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'];

const EMPTY_FORM = {
  assetId: '',
  title: '',
  description: '',
  priority: 'MEDIUM',
};

export function MaintenancePage() {
  const { isStaffOrAdmin } = useAuth();
  const { toast } = useToast();

  const [requests, setRequests] = useState([]);
  const [assets, setAssets] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [resolveTarget, setResolveTarget] = useState(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [resolveError, setResolveError] = useState('');
  const [resolving, setResolving] = useState(false);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadRequests = useCallback(
    async (filter = statusFilter) => {
      try {
        const query = filter && filter !== 'ALL' ? `?status=${encodeURIComponent(filter)}` : '';
        const data = await apiRequest(`/maintenance-requests${query}`);
        setRequests(data || []);
      } catch (err) {
        toast(err.message || 'Failed to load maintenance requests', 'error');
      } finally {
        setLoading(false);
      }
    },
    [statusFilter, toast]
  );

  useEffect(() => {
    loadRequests(statusFilter);
  }, [statusFilter, loadRequests]);

  const openCreateDrawer = async () => {
    setForm(EMPTY_FORM);
    setFormError('');
    setCreateOpen(true);
    try {
      const data = await apiRequest('/assets');
      setAssets(data || []);
    } catch (err) {
      setFormError(err.message || 'Could not load assets');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await apiRequest('/maintenance-requests', {
        method: 'POST',
        body: {
          assetId: Number(form.assetId),
          title: form.title.trim(),
          description: form.description.trim(),
          priority: form.priority,
        },
      });
      toast('Maintenance request raised');
      setCreateOpen(false);
      await loadRequests(statusFilter);
    } catch (err) {
      setFormError(err.message || 'Could not raise maintenance request');
    } finally {
      setSaving(false);
    }
  };

  const handleStartWork = async (reqItem) => {
    try {
      await apiRequest(`/maintenance-requests/${reqItem.id}/status`, {
        method: 'PUT',
        body: { status: 'IN_PROGRESS' },
      });
      toast('Repair work started');
      await loadRequests(statusFilter);
    } catch (err) {
      toast(err.message || 'Could not start work', 'error');
    }
  };

  const openResolveDrawer = (reqItem) => {
    setResolveTarget(reqItem);
    setResolutionNotes('');
    setResolveError('');
  };

  const handleResolve = async (e) => {
    e.preventDefault();
    if (!resolveTarget) return;
    setResolveError('');
    setResolving(true);
    try {
      await apiRequest(`/maintenance-requests/${resolveTarget.id}/status`, {
        method: 'PUT',
        body: {
          status: 'RESOLVED',
          resolutionNotes: resolutionNotes.trim(),
        },
      });
      toast('Maintenance request resolved and asset restored');
      setResolveTarget(null);
      await loadRequests(statusFilter);
    } catch (err) {
      setResolveError(err.message || 'Could not resolve request');
    } finally {
      setResolving(false);
    }
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await apiRequest(`/maintenance-requests/${cancelTarget.id}/status`, {
        method: 'PUT',
        body: { status: 'CANCELLED' },
      });
      toast('Maintenance request cancelled and asset restored');
      setCancelTarget(null);
      await loadRequests(statusFilter);
    } catch (err) {
      toast(err.message || 'Could not cancel request', 'error');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <div className="page-eyebrow">07 / Repair Ledger</div>
          <h1 className="page-title">Maintenance</h1>
          <p className="page-subtitle">
            Report hardware faults, track active repairs, and restore assets without breaking custody.
          </p>
        </div>
        <ClickSpark
          sparkColor="#1d4ed8"
          sparkSize={8}
          sparkRadius={22}
          sparkCount={7}
          sparkWidth={1.5}
          duration={320}
          style={{ width: 'auto', height: 'auto', display: 'inline-block' }}
        >
          <button type="button" className="btn btn-primary" onClick={openCreateDrawer}>
            <Plus size={15} />
            Raise request
          </button>
        </ClickSpark>
      </div>

      <div className="toolbar">
        <div className="field" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <label htmlFor="maint-status-filter" style={{ margin: 0, whiteSpace: 'nowrap' }}>
            Status
          </label>
          <select
            id="maint-status-filter"
            style={{ width: 180, height: 36 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt === 'ALL' ? 'All' : opt.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
        <span className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
          {requests.length} requests
        </span>
      </div>

      <div className="ledger-card">
        <div className="ledger-wrap">
          {loading ? (
            <div className="empty-state">Loading maintenance requests…</div>
          ) : requests.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__title">No maintenance requests found</div>
              <div>
                {statusFilter === 'ALL'
                  ? 'Click "Raise request" to report a hardware fault.'
                  : 'Try switching the status filter to All.'}
              </div>
            </div>
          ) : (
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Asset</th>
                  <th>Title</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Reported Date</th>
                  <th>Reported By</th>
                  <th>Resolved Date</th>
                  {isStaffOrAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {requests.map((item) => {
                  const isOpen = item.status === 'OPEN';
                  const isInProgress = item.status === 'IN_PROGRESS';
                  return (
                    <tr key={item.id}>
                      <td>
                        <span className="code-chip">{item.assetCode}</span>
                        <div className="cell-secondary">{item.assetName}</div>
                      </td>
                      <td style={{ maxWidth: 280 }}>
                        <div className="cell-primary">{item.title}</div>
                        <div className="cell-secondary">{item.description}</div>
                        {item.resolutionNotes && (
                          <div className="cell-secondary" style={{ color: 'var(--ok-ink)', marginTop: 4 }}>
                            Resolution: {item.resolutionNotes}
                          </div>
                        )}
                      </td>
                      <td>
                        <StatusBadge status={item.priority} />
                      </td>
                      <td>
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {formatDate(item.reportedDate)}
                      </td>
                      <td style={{ color: 'var(--ink-secondary)' }}>{item.reportedByName}</td>
                      <td className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                        {formatDate(item.resolvedDate)}
                      </td>
                      {isStaffOrAdmin && (
                        <td>
                          {isOpen || isInProgress ? (
                            <div className="actions-cell">
                              {isOpen && (
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  onClick={() => handleStartWork(item)}
                                >
                                  <Play size={12} />
                                  Start Work
                                </button>
                              )}
                              {isInProgress && (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => openResolveDrawer(item)}
                                >
                                  <Check size={12} />
                                  Resolve
                                </button>
                              )}
                              <button
                                type="button"
                                className="icon-btn icon-btn--danger"
                                title="Cancel request"
                                onClick={() => setCancelTarget(item)}
                              >
                                <XCircle size={14} />
                              </button>
                            </div>
                          ) : (
                            <span style={{ color: 'var(--ink-muted)' }}>—</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Drawer
        open={createOpen}
        title="Raise Maintenance Request"
        subtitle="The asset moves to UNDER_MAINTENANCE immediately while keeping any active assignment intact."
        onClose={() => setCreateOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="maint-create-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Submitting…' : 'Submit request'}
            </button>
          </>
        }
      >
        <form id="maint-create-form" className="login-form" onSubmit={handleCreate}>
          <div className="field">
            <label htmlFor="maint-asset">
              Asset <span className="field__req">*</span>
            </label>
            <select
              id="maint-asset"
              required
              value={form.assetId}
              onChange={(e) => setForm({ ...form, assetId: e.target.value })}
            >
              <option value="">Select asset…</option>
              {assets.map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.assetCode} - {asset.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="maint-title">
              Title <span className="field__req">*</span>
            </label>
            <input
              id="maint-title"
              required
              maxLength={100}
              placeholder="e.g. Screen flickering"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div className="field">
            <label htmlFor="maint-desc">
              Description <span className="field__req">*</span>
            </label>
            <textarea
              id="maint-desc"
              rows={4}
              required
              placeholder="Describe the hardware issue and steps to reproduce"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="field">
            <label htmlFor="maint-priority">Priority</label>
            <select
              id="maint-priority"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          {formError && <div className="field-error">{formError}</div>}
        </form>
      </Drawer>

      <Drawer
        open={Boolean(resolveTarget)}
        title="Resolve Maintenance Request"
        subtitle="The asset will return to ASSIGNED if it has an active loan, or AVAILABLE otherwise."
        onClose={() => setResolveTarget(null)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setResolveTarget(null)}>
              Cancel
            </button>
            <button type="submit" form="maint-resolve-form" className="btn btn-primary" disabled={resolving}>
              {resolving ? 'Resolving…' : 'Confirm'}
            </button>
          </>
        }
      >
        {resolveTarget && (
          <form id="maint-resolve-form" className="login-form" onSubmit={handleResolve}>
            <div className="meter-card" style={{ boxShadow: 'none', background: 'var(--bg)' }}>
              <div className="code-chip" style={{ marginBottom: 8 }}>
                {resolveTarget.assetCode}
              </div>
              <div className="cell-primary">{resolveTarget.title}</div>
              <div className="cell-secondary" style={{ marginTop: 4 }}>
                {resolveTarget.assetName} · Reported by {resolveTarget.reportedByName}
              </div>
            </div>
            <div className="field">
              <label htmlFor="maint-notes">
                Resolution notes <span className="field__req">*</span>
              </label>
              <textarea
                id="maint-notes"
                rows={4}
                required
                placeholder="Describe what was repaired or replaced"
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
              />
            </div>
            {resolveError && <div className="field-error">{resolveError}</div>}
          </form>
        )}
      </Drawer>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel maintenance request?"
        message={
          cancelTarget
            ? `Cancel "${cancelTarget.title}" for ${cancelTarget.assetCode}? The asset will automatically return to ASSIGNED (if currently loaned) or AVAILABLE.`
            : ''
        }
        confirmLabel="Cancel request"
        busy={cancelling}
        onCancel={() => setCancelTarget(null)}
        onConfirm={handleCancel}
      />
    </>
  );
}
