import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../components/ui/StatusBadge';
import { Drawer } from '../components/ui/Drawer';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import ClickSpark from '../components/reactbits/ClickSpark-JS-CSS/ClickSpark';

const todayIso = () => new Date().toISOString().split('T')[0];

const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  department: '',
  designation: '',
  joiningDate: todayIso(),
};

export function EmployeesPage() {
  const { isAdmin, isStaffOrAdmin } = useAuth();
  const { toast } = useToast();

  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const data = await apiRequest('/employees');
      setEmployees(data || []);
    } catch (err) {
      toast(err.message || 'Failed to load employees', 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (isStaffOrAdmin) loadData();
  }, [isStaffOrAdmin, loadData]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (emp) =>
        `${emp.firstName} ${emp.lastName}`.toLowerCase().includes(q) ||
        emp.email?.toLowerCase().includes(q) ||
        emp.department?.toLowerCase().includes(q) ||
        emp.designation?.toLowerCase().includes(q)
    );
  }, [employees, query]);

  if (!isStaffOrAdmin) {
    return <Navigate to="/" replace />;
  }

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, joiningDate: todayIso() });
    setFormError('');
    setDrawerOpen(true);
  };

  const openEdit = (emp) => {
    setEditingId(emp.id);
    setForm({
      firstName: emp.firstName || '',
      lastName: emp.lastName || '',
      email: emp.email || '',
      phone: emp.phone || '',
      department: emp.department || '',
      designation: emp.designation || '',
      joiningDate: emp.joiningDate || todayIso(),
    });
    setFormError('');
    setDrawerOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        department: form.department.trim(),
        designation: form.designation.trim(),
        joiningDate: form.joiningDate,
      };
      if (editingId) {
        await apiRequest(`/employees/${editingId}`, { method: 'PUT', body: payload });
        toast('Employee updated');
      } else {
        await apiRequest('/employees', { method: 'POST', body: payload });
        toast('Employee added');
      }
      setDrawerOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err.message || 'Could not save employee');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/employees/${deleteTarget.id}`, { method: 'DELETE' });
      toast('Employee deleted');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      toast(err.message || 'Could not delete employee', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <div className="page-eyebrow">05 / Directory</div>
          <h1 className="page-title">Employees</h1>
          <p className="page-subtitle">Custodian directory across engineering, operations, and business teams.</p>
        </div>
        {isAdmin && (
          <ClickSpark sparkColor="#1d4ed8" sparkSize={8} sparkRadius={22} sparkCount={7} sparkWidth={1.5} duration={320} style={{ width: 'auto', height: 'auto', display: 'inline-block' }}>
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={15} />
              Add employee
            </button>
          </ClickSpark>
        )}
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={15} className="search-box__icon" />
          <input
            type="search"
            className="search-box__input"
            placeholder="Search name, email, department…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <span className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
          {filtered.length} custodians
        </span>
      </div>

      <div className="ledger-card">
        <div className="ledger-wrap">
          {loading ? (
            <div className="empty-state">Loading employees…</div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__title">No employees found</div>
              <div>Register team members to begin assigning hardware.</div>
            </div>
          ) : (
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Contact</th>
                  <th>Department</th>
                  <th>Designation</th>
                  <th>Joined</th>
                  {isAdmin && <th style={{ width: 110 }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((emp) => (
                  <tr key={emp.id}>
                    <td className="cell-primary">
                      {emp.firstName} {emp.lastName}
                    </td>
                    <td>
                      <div>{emp.email}</div>
                      <div className="cell-secondary mono">{emp.phone || 'No phone'}</div>
                    </td>
                    <td>
                      <span className="tag-chip">{emp.department}</span>
                    </td>
                    <td style={{ color: 'var(--ink-secondary)' }}>{emp.designation}</td>
                    <td className="mono" style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                      {formatDate(emp.joiningDate)}
                    </td>
                    {isAdmin && (
                      <td>
                        <div className="actions-cell">
                          <button type="button" className="icon-btn" title="Edit employee" onClick={() => openEdit(emp)}>
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn--danger"
                            title="Delete employee"
                            onClick={() => setDeleteTarget(emp)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Drawer
        open={drawerOpen}
        title={editingId ? 'Edit employee' : 'Add employee'}
        subtitle="Only administrators can create, update, or delete directory records."
        onClose={() => setDrawerOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setDrawerOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="emp-drawer-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create employee'}
            </button>
          </>
        }
      >
        <form id="emp-drawer-form" className="login-form" onSubmit={handleSave}>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="emp-first">
                First name <span className="field__req">*</span>
              </label>
              <input
                id="emp-first"
                required
                maxLength={50}
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="emp-last">
                Last name <span className="field__req">*</span>
              </label>
              <input
                id="emp-last"
                required
                maxLength={50}
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor="emp-email">
              Email <span className="field__req">*</span>
            </label>
            <input
              id="emp-email"
              type="email"
              required
              maxLength={100}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="emp-phone">Phone</label>
            <input
              id="emp-phone"
              maxLength={15}
              className="mono"
              placeholder="+1 555 0100"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="emp-dept">
                Department <span className="field__req">*</span>
              </label>
              <input
                id="emp-dept"
                required
                maxLength={100}
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="emp-role">
                Designation <span className="field__req">*</span>
              </label>
              <input
                id="emp-role"
                required
                maxLength={100}
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor="emp-date">
              Joining date <span className="field__req">*</span>
            </label>
            <input
              id="emp-date"
              type="date"
              required
              value={form.joiningDate}
              onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
            />
          </div>
          {formError && <div className="field-error">{formError}</div>}
        </form>
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete employee?"
        message={
          deleteTarget
            ? `Remove ${deleteTarget.firstName} ${deleteTarget.lastName}? Employees with assignment history cannot be deleted.`
            : ''
        }
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
