import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Drawer } from '../components/ui/Drawer';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import ClickSpark from '../components/reactbits/ClickSpark-JS-CSS/ClickSpark';

const EMPTY_FORM = { name: '', description: '' };

export function CategoriesPage() {
  const { isAdmin, isStaffOrAdmin } = useAuth();
  const { toast } = useToast();

  const [categories, setCategories] = useState([]);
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
      const data = await apiRequest('/categories');
      setCategories(data || []);
    } catch (err) {
      toast(err.message || 'Failed to load categories', 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (cat) =>
        cat.name?.toLowerCase().includes(q) || cat.description?.toLowerCase().includes(q)
    );
  }, [categories, query]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setDrawerOpen(true);
  };

  const openEdit = (cat) => {
    setEditingId(cat.id);
    setForm({ name: cat.name || '', description: cat.description || '' });
    setFormError('');
    setDrawerOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
      };
      if (editingId) {
        await apiRequest(`/categories/${editingId}`, { method: 'PUT', body: payload });
        toast('Category updated');
      } else {
        await apiRequest('/categories', { method: 'POST', body: payload });
        toast('Category created');
      }
      setDrawerOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err.message || 'Could not save category');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/categories/${deleteTarget.id}`, { method: 'DELETE' });
      toast('Category deleted');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      toast(err.message || 'Could not delete category', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <div className="page-eyebrow">03 / Taxonomy</div>
          <h1 className="page-title">Categories</h1>
          <p className="page-subtitle">Structured hardware groups used to organize the asset registry.</p>
        </div>
        {isStaffOrAdmin && (
          <ClickSpark sparkColor="#1d4ed8" sparkSize={8} sparkRadius={22} sparkCount={7} sparkWidth={1.5} duration={320} style={{ width: 'auto', height: 'auto', display: 'inline-block' }}>
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={15} />
              Add category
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
            placeholder="Filter categories…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <span className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
          {filtered.length} records
        </span>
      </div>

      <div className="ledger-card">
        <div className="ledger-wrap">
          {loading ? (
            <div className="empty-state">Loading categories…</div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__title">No categories found</div>
              <div>Create equipment types such as Laptops, Monitors, or Peripherals.</div>
            </div>
          ) : (
            <table className="ledger-table">
              <thead>
                <tr>
                  <th style={{ width: 64 }}>#</th>
                  <th>Name</th>
                  <th>Description</th>
                  {isStaffOrAdmin && <th style={{ width: 110 }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((cat, index) => (
                  <tr key={cat.id}>
                    <td className="mono" style={{ color: 'var(--ink-muted)' }}>
                      {String(index + 1).padStart(2, '0')}
                    </td>
                    <td className="cell-primary">{cat.name}</td>
                    <td style={{ color: 'var(--ink-secondary)' }}>
                      {cat.description || 'No description provided'}
                    </td>
                    {isStaffOrAdmin && (
                      <td>
                        <div className="actions-cell">
                          <button type="button" className="icon-btn" title="Edit category" onClick={() => openEdit(cat)}>
                            <Pencil size={14} />
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              className="icon-btn icon-btn--danger"
                              title="Delete category"
                              onClick={() => setDeleteTarget(cat)}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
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
        title={editingId ? 'Edit category' : 'New category'}
        subtitle="Keep naming consistent for clean reporting."
        onClose={() => setDrawerOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setDrawerOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="cat-drawer-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create category'}
            </button>
          </>
        }
      >
        <form id="cat-drawer-form" className="login-form" onSubmit={handleSave}>
          <div className="field">
            <label htmlFor="cat-name">
              Category name <span className="field__req">*</span>
            </label>
            <input
              id="cat-name"
              required
              maxLength={100}
              placeholder="Laptops, Monitors, Printers"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="cat-desc">Description</label>
            <textarea
              id="cat-desc"
              rows={4}
              maxLength={255}
              placeholder="Brief scope of equipment included in this group"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          {formError && <div className="field-error">{formError}</div>}
        </form>
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete category?"
        message={
          deleteTarget
            ? `Remove "${deleteTarget.name}"? Categories referenced by existing assets cannot be deleted.`
            : ''
        }
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
