import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { CornerDownLeft, Plus, Search } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StatusBadge, formatDate } from '../components/ui/StatusBadge';
import { Drawer } from '../components/ui/Drawer';
import ClickSpark from '../components/reactbits/ClickSpark-JS-CSS/ClickSpark';

const todayIso = () => new Date().toISOString().split('T')[0];

export function AssignmentsPage() {
  const { isStaffOrAdmin } = useAuth();
  const { toast } = useToast();

  const [assignments, setAssignments] = useState([]);
  const [availableAssets, setAvailableAssets] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [stateFilter, setStateFilter] = useState('ALL');

  const [assignOpen, setAssignOpen] = useState(false);
  const [assignForm, setAssignForm] = useState({ assetId: '', employeeId: '', assignedDate: todayIso() });
  const [assignError, setAssignError] = useState('');
  const [assignSaving, setAssignSaving] = useState(false);

  const [returnTarget, setReturnTarget] = useState(null);
  const [returnDate, setReturnDate] = useState(todayIso());
  const [returnError, setReturnError] = useState('');
  const [returnSaving, setReturnSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const rows = await apiRequest('/assignments');
      setAssignments(rows || []);
    } catch (err) {
      toast(err.message || 'Failed to load assignments', 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (isStaffOrAdmin) loadData();
  }, [isStaffOrAdmin, loadData]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return assignments.filter((item) => {
      const isActive = item.returnDate === null;
      if (stateFilter === 'ACTIVE' && !isActive) return false;
      if (stateFilter === 'RETURNED' && isActive) return false;
      if (!q) return true;
      return (
        item.asset?.assetCode?.toLowerCase().includes(q) ||
        item.asset?.name?.toLowerCase().includes(q) ||
        `${item.employee?.firstName} ${item.employee?.lastName}`.toLowerCase().includes(q) ||
        item.employee?.department?.toLowerCase().includes(q)
      );
    });
  }, [assignments, query, stateFilter]);

  if (!isStaffOrAdmin) {
    return <Navigate to="/" replace />;
  }

  const openAssignDrawer = async () => {
    setAssignError('');
    setAssignForm({ assetId: '', employeeId: '', assignedDate: todayIso() });
    setAssignOpen(true);
    try {
      const [avail, emps] = await Promise.all([
        apiRequest('/assets/status/AVAILABLE'),
        apiRequest('/employees'),
      ]);
      setAvailableAssets(avail || []);
      setEmployees(emps || []);
    } catch (err) {
      setAssignError(err.message || 'Could not load available assets or employees');
    }
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    setAssignError('');
    setAssignSaving(true);
    try {
      await apiRequest('/assignments', {
        method: 'POST',
        body: {
          assetId: Number(assignForm.assetId),
          employeeId: Number(assignForm.employeeId),
          assignedDate: assignForm.assignedDate,
        },
      });
      toast('Asset assigned successfully');
      setAssignOpen(false);
      await loadData();
    } catch (err) {
      setAssignError(err.message || 'Could not assign asset');
    } finally {
      setAssignSaving(false);
    }
  };

  const openReturnDrawer = (assignment) => {
    setReturnTarget(assignment);
    setReturnDate(todayIso());
    setReturnError('');
  };

  const handleReturn = async (e) => {
    e.preventDefault();
    if (!returnTarget) return;
    setReturnError('');
    setReturnSaving(true);
    try {
      await apiRequest(`/assignments/${returnTarget.id}/return`, {
        method: 'PUT',
        body: { returnDate },
      });
      toast('Asset marked as returned');
      setReturnTarget(null);
      await loadData();
    } catch (err) {
      setReturnError(err.message || 'Could not process return');
    } finally {
      setReturnSaving(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <div className="page-eyebrow">04 / Custody Ledger</div>
          <h1 className="page-title">Assignments</h1>
          <p className="page-subtitle">Issue available equipment to employees and record atomic check-ins.</p>
        </div>
        <ClickSpark sparkColor="#1d4ed8" sparkSize={8} sparkRadius={22} sparkCount={7} sparkWidth={1.5} duration={320} style={{ width: 'auto', height: 'auto', display: 'inline-block' }}>
          <button type="button" className="btn btn-primary" onClick={openAssignDrawer}>
            <Plus size={15} />
            New assignment
          </button>
        </ClickSpark>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={15} className="search-box__icon" />
          <input
            type="search"
            className="search-box__input"
            placeholder="Search asset code, device, or employee…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="filter-pills">
          {['ALL', 'ACTIVE', 'RETURNED'].map((mode) => (
            <button
              key={mode}
              type="button"
              className={`filter-pill${stateFilter === mode ? ' active' : ''}`}
              onClick={() => setStateFilter(mode)}
            >
              {mode === 'ALL' ? 'All' : mode === 'ACTIVE' ? 'Active' : 'Returned'}
            </button>
          ))}
        </div>
      </div>

      <div className="ledger-card">
        <div className="ledger-wrap">
          {loading ? (
            <div className="empty-state">Loading assignments…</div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__title">No assignments found</div>
              <div>Click “New assignment” to issue an available device.</div>
            </div>
          ) : (
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Asset</th>
                  <th>Custodian</th>
                  <th>Assigned</th>
                  <th>Returned</th>
                  <th>Status</th>
                  <th style={{ width: 120 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const isActive = item.returnDate === null;
                  return (
                    <tr key={item.id}>
                      <td>
                        <span className="code-chip">{item.asset?.assetCode}</span>
                        <div className="cell-secondary">{item.asset?.name}</div>
                      </td>
                      <td>
                        <div className="cell-primary">
                          {item.employee?.firstName} {item.employee?.lastName}
                        </div>
                        <div className="cell-secondary">{item.employee?.department}</div>
                      </td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {formatDate(item.assignedDate)}
                      </td>
                      <td className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                        {formatDate(item.returnDate)}
                      </td>
                      <td>
                        <StatusBadge status={isActive ? 'ACTIVE' : 'RETURNED'} />
                      </td>
                      <td>
                        {isActive ? (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => openReturnDrawer(item)}
                          >
                            <CornerDownLeft size={13} />
                            Return
                          </button>
                        ) : (
                          <span style={{ color: 'var(--ink-muted)' }}>—</span>
                        )}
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
        open={assignOpen}
        title="Assign asset"
        subtitle="Only AVAILABLE assets can be checked out to an employee."
        onClose={() => setAssignOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setAssignOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="assign-drawer-form" className="btn btn-primary" disabled={assignSaving}>
              {assignSaving ? 'Assigning…' : 'Confirm assignment'}
            </button>
          </>
        }
      >
        <form id="assign-drawer-form" className="login-form" onSubmit={handleAssign}>
          <div className="field">
            <label htmlFor="assign-asset">
              Available asset <span className="field__req">*</span>
            </label>
            <select
              id="assign-asset"
              required
              value={assignForm.assetId}
              onChange={(e) => setAssignForm({ ...assignForm, assetId: e.target.value })}
            >
              <option value="">Select asset…</option>
              {availableAssets.map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.assetCode} — {asset.name} ({asset.brand})
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="assign-emp">
              Employee <span className="field__req">*</span>
            </label>
            <select
              id="assign-emp"
              required
              value={assignForm.employeeId}
              onChange={(e) => setAssignForm({ ...assignForm, employeeId: e.target.value })}
            >
              <option value="">Select employee…</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.firstName} {emp.lastName} — {emp.department}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="assign-date">
              Assigned date <span className="field__req">*</span>
            </label>
            <input
              id="assign-date"
              type="date"
              required
              value={assignForm.assignedDate}
              onChange={(e) => setAssignForm({ ...assignForm, assignedDate: e.target.value })}
            />
          </div>
          {assignError && <div className="field-error">{assignError}</div>}
        </form>
      </Drawer>

      <Drawer
        open={Boolean(returnTarget)}
        title="Return asset"
        subtitle="The asset will automatically switch back to AVAILABLE."
        onClose={() => setReturnTarget(null)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setReturnTarget(null)}>
              Cancel
            </button>
            <button type="submit" form="return-drawer-form" className="btn btn-primary" disabled={returnSaving}>
              {returnSaving ? 'Processing…' : 'Confirm return'}
            </button>
          </>
        }
      >
        {returnTarget && (
          <form id="return-drawer-form" className="login-form" onSubmit={handleReturn}>
            <div className="meter-card" style={{ boxShadow: 'none', background: 'var(--bg)' }}>
              <div className="code-chip" style={{ marginBottom: 8 }}>
                {returnTarget.asset?.assetCode}
              </div>
              <div className="cell-primary">{returnTarget.asset?.name}</div>
              <div className="cell-secondary" style={{ marginTop: 4 }}>
                Held by {returnTarget.employee?.firstName} {returnTarget.employee?.lastName} since{' '}
                {formatDate(returnTarget.assignedDate)}
              </div>
            </div>
            <div className="field">
              <label htmlFor="return-date">
                Return date <span className="field__req">*</span>
              </label>
              <input
                id="return-date"
                type="date"
                required
                min={returnTarget.assignedDate}
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
              />
            </div>
            {returnError && <div className="field-error">{returnError}</div>}
          </form>
        )}
      </Drawer>
    </>
  );
}
