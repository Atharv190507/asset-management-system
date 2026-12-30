import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ASSET_STATUSES, StatusBadge } from '../components/ui/StatusBadge';
import { Drawer } from '../components/ui/Drawer';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import ClickSpark from '../components/reactbits/ClickSpark-JS-CSS/ClickSpark';

const EMPTY_FORM = {
  assetCode: '',
  name: '',
  categoryId: '',
  brand: '',
  status: 'AVAILABLE',
};

export function AssetsPage() {
  const { isAdmin, isStaffOrAdmin } = useAuth();
  const { toast } = useToast();

  const [assets, setAssets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [assetRows, catRows] = await Promise.all([
        apiRequest('/assets'),
        apiRequest('/categories'),
      ]);
      setAssets(assetRows || []);
      setCategories(catRows || []);
    } catch (err) {
      toast(err.message || 'Failed to load assets', 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return assets.filter((asset) => {
      if (statusFilter !== 'ALL' && asset.status !== statusFilter) return false;
      if (!q) return true;
      return (
        asset.assetCode?.toLowerCase().includes(q) ||
        asset.name?.toLowerCase().includes(q) ||
        asset.brand?.toLowerCase().includes(q) ||
        asset.category?.name?.toLowerCase().includes(q)
      );
    });
  }, [assets, query, statusFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setDrawerOpen(true);
  };

  const openEdit = (asset) => {
    setEditingId(asset.id);
    setForm({
      assetCode: asset.assetCode || '',
      name: asset.name || '',
      categoryId: asset.category?.id ? String(asset.category.id) : '',
      brand: asset.brand || '',
      status: asset.status || 'AVAILABLE',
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
        assetCode: form.assetCode.trim(),
        name: form.name.trim(),
        categoryId: Number(form.categoryId),
        brand: form.brand.trim(),
        status: form.status,
      };
      if (editingId) {
        await apiRequest(`/assets/${editingId}`, { method: 'PUT', body: payload });
        toast('Asset updated');
      } else {
        await apiRequest('/assets', { method: 'POST', body: payload });
        toast('Asset added to registry');
      }
      setDrawerOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err.message || 'Could not save asset');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/assets/${deleteTarget.id}`, { method: 'DELETE' });
      toast('Asset deleted');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      toast(err.message || 'Could not delete asset', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <div className="page-eyebrow">02 / Hardware Inventory</div>
          <h1 className="page-title">Assets</h1>
          <p className="page-subtitle">Serialized devices, classifications, and real-time deployment status.</p>
        </div>
        {isStaffOrAdmin && (
          <ClickSpark sparkColor="#1d4ed8" sparkSize={8} sparkRadius={22} sparkCount={7} sparkWidth={1.5} duration={320} style={{ width: 'auto', height: 'auto', display: 'inline-block' }}>
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={15} />
              Add asset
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
            placeholder="Search code, name, brand, category…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="filter-pills" role="group" aria-label="Filter by status">
          <button
            type="button"
            className={`filter-pill${statusFilter === 'ALL' ? ' active' : ''}`}
            onClick={() => setStatusFilter('ALL')}
          >
            All <span className="mono">{assets.length}</span>
          </button>
          {ASSET_STATUSES.map((s) => (
            <button
              key={s.value}
              type="button"
              className={`filter-pill${statusFilter === s.value ? ' active' : ''}`}
              onClick={() => setStatusFilter(s.value)}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="ledger-card">
        <div className="ledger-wrap">
          {loading ? (
            <div className="empty-state">Loading assets…</div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__title">No matching assets</div>
              <div>Try adjusting your search or add a new hardware record.</div>
            </div>
          ) : (
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Brand</th>
                  <th>Status</th>
                  {isStaffOrAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((asset) => (
                  <tr key={asset.id}>
                    <td>
                      <span className="code-chip">{asset.assetCode}</span>
                    </td>
                    <td className="cell-primary">{asset.name}</td>
                    <td>
                      <span className="tag-chip">{asset.category?.name || 'Uncategorized'}</span>
                    </td>
                    <td style={{ color: 'var(--ink-secondary)' }}>{asset.brand}</td>
                    <td>
                      <StatusBadge status={asset.status} />
                    </td>
                    {isStaffOrAdmin && (
                      <td>
                        <div className="actions-cell">
                          <button
                            type="button"
                            className="icon-btn"
                            title="Edit asset"
                            onClick={() => openEdit(asset)}
                          >
                            <Pencil size={14} />
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              className="icon-btn icon-btn--danger"
                              title="Delete asset"
                              onClick={() => setDeleteTarget(asset)}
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
        title={editingId ? 'Edit asset' : 'Register new asset'}
        subtitle="Changes sync directly with the Spring Boot 4 inventory API."
        onClose={() => setDrawerOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setDrawerOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="asset-drawer-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create asset'}
            </button>
          </>
        }
      >
        <form id="asset-drawer-form" className="login-form" onSubmit={handleSave}>
          <div className="field">
            <label htmlFor="asset-code">
              Asset code <span className="field__req">*</span>
            </label>
            <input
              id="asset-code"
              className="mono"
              required
              maxLength={20}
              placeholder="AST-LAP-0001"
              value={form.assetCode}
              onChange={(e) => setForm({ ...form, assetCode: e.target.value })}
            />
          </div>

          <div className="field">
            <label htmlFor="asset-name">
              Asset name <span className="field__req">*</span>
            </label>
            <input
              id="asset-name"
              required
              maxLength={100}
              placeholder="MacBook Pro 16"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="asset-category">
                Category <span className="field__req">*</span>
              </label>
              <select
                id="asset-category"
                required
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              >
                <option value="">Select category…</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="asset-brand">
                Brand <span className="field__req">*</span>
              </label>
              <input
                id="asset-brand"
                required
                maxLength={50}
                placeholder="Apple, Dell, Lenovo"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="asset-status">
              Status <span className="field__req">*</span>
            </label>
            <select
              id="asset-status"
              required
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {ASSET_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          {formError && <div className="field-error">{formError}</div>}
        </form>
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete asset?"
        message={
          deleteTarget
            ? `Permanently remove ${deleteTarget.assetCode} (${deleteTarget.name}) from the inventory ledger?`
            : ''
        }
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
