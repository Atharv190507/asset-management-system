import { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { RoleBadge } from '../components/ui/StatusBadge';
import { Drawer } from '../components/ui/Drawer';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import ClickSpark from '../components/reactbits/ClickSpark-JS-CSS/ClickSpark';

const EMPTY_FORM = { name: '', email: '', password: '', role: 'IT_STAFF' };

export function UsersPage() {
  const { isAdmin, user: currentUser } = useAuth();
  const { toast } = useToast();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadUsers = useCallback(async () => {
    try {
      const data = await apiRequest('/users');
      setUsers(data || []);
    } catch (err) {
      toast(err.message || 'Failed to load users', 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (isAdmin) loadUsers();
  }, [isAdmin, loadUsers]);

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await apiRequest('/users', {
        method: 'POST',
        body: {
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role,
        },
      });
      toast('User account created');
      setDrawerOpen(false);
      setForm(EMPTY_FORM);
      await loadUsers();
    } catch (err) {
      setFormError(err.message || 'Could not create user');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/users/${deleteTarget.id}`, { method: 'DELETE' });
      toast('User deleted');
      setDeleteTarget(null);
      await loadUsers();
    } catch (err) {
      toast(err.message || 'Could not delete user', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <div className="page-eyebrow">06 / Access Control</div>
          <h1 className="page-title">Users</h1>
          <p className="page-subtitle">Workspace accounts and RBAC roles enforced by Spring Security 7.</p>
        </div>
        <ClickSpark sparkColor="#1d4ed8" sparkSize={8} sparkRadius={22} sparkCount={7} sparkWidth={1.5} duration={320} style={{ width: 'auto', height: 'auto', display: 'inline-block' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setForm(EMPTY_FORM);
              setFormError('');
              setDrawerOpen(true);
            }}
          >
            <Plus size={15} />
            Add user
          </button>
        </ClickSpark>
      </div>

      <div className="ledger-card">
        <div className="ledger-wrap">
          {loading ? (
            <div className="empty-state">Loading users…</div>
          ) : users.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__title">No users found</div>
            </div>
          ) : (
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th style={{ width: 90 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((item) => {
                  const isSelf = item.email === currentUser?.email;
                  return (
                    <tr key={item.id}>
                      <td className="cell-primary">
                        {item.name} {isSelf && <span className="tag-chip" style={{ marginLeft: 6 }}>You</span>}
                      </td>
                      <td className="mono" style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                        {item.email}
                      </td>
                      <td>
                        <RoleBadge role={item.role} />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="icon-btn icon-btn--danger"
                          title={isSelf ? 'Current account' : 'Delete user'}
                          disabled={isSelf}
                          style={isSelf ? { opacity: 0.35, cursor: 'not-allowed' } : undefined}
                          onClick={() => setDeleteTarget(item)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Drawer
        open={drawerOpen}
        title="Create workspace user"
        subtitle="Passwords must be at least 6 characters and are hashed with BCrypt."
        onClose={() => setDrawerOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setDrawerOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="user-drawer-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Creating…' : 'Create user'}
            </button>
          </>
        }
      >
        <form id="user-drawer-form" className="login-form" onSubmit={handleSave}>
          <div className="field">
            <label htmlFor="u-name">
              Full name <span className="field__req">*</span>
            </label>
            <input
              id="u-name"
              required
              maxLength={100}
              placeholder="Raj Kumar"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="u-email">
              Email <span className="field__req">*</span>
            </label>
            <input
              id="u-email"
              type="email"
              required
              maxLength={100}
              placeholder="raj@company.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="u-pass">
              Password <span className="field__req">*</span>
            </label>
            <input
              id="u-pass"
              type="password"
              required
              minLength={6}
              maxLength={100}
              placeholder="Minimum 6 characters"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="u-role">
              Role <span className="field__req">*</span>
            </label>
            <select
              id="u-role"
              required
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              <option value="ADMIN">Admin</option>
              <option value="IT_STAFF">IT Staff</option>
              <option value="EMPLOYEE">Employee</option>
            </select>
          </div>
          {formError && <div className="field-error">{formError}</div>}
        </form>
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete user?"
        message={
          deleteTarget
            ? `Revoke access and delete account ${deleteTarget.email}?`
            : ''
        }
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
