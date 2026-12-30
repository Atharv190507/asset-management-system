import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Box, CheckCircle2, Layers, Users } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge, formatDate } from '../components/ui/StatusBadge';
import BlurText from '../components/reactbits/BlurText-JS-CSS/BlurText';
import CountUp from '../components/reactbits/CountUp-JS-CSS/CountUp';
import SpotlightCard from '../components/reactbits/SpotlightCard-JS-CSS/SpotlightCard';
import ClickSpark from '../components/reactbits/ClickSpark-JS-CSS/ClickSpark';

export function DashboardPage() {
  const { user, isStaffOrAdmin } = useAuth();
  const [state, setState] = useState({
    loading: true,
    error: '',
    assets: [],
    categories: [],
    employees: [],
    assignments: [],
  });

  useEffect(() => {
    let active = true;
    const requests = [
      apiRequest('/assets'),
      apiRequest('/categories'),
      isStaffOrAdmin ? apiRequest('/employees') : Promise.resolve([]),
      isStaffOrAdmin ? apiRequest('/assignments/active') : Promise.resolve([]),
    ];

    Promise.all(requests)
      .then(([assets, categories, employees, assignments]) => {
        if (!active) return;
        setState({
          loading: false,
          error: '',
          assets: assets || [],
          categories: categories || [],
          employees: employees || [],
          assignments: assignments || [],
        });
      })
      .catch((err) => {
        if (!active) return;
        setState((prev) => ({
          ...prev,
          loading: false,
          error: err.message || 'Could not load dashboard metrics.',
        }));
      });

    return () => {
      active = false;
    };
  }, [isStaffOrAdmin]);

  const counts = {
    total: state.assets.length,
    available: state.assets.filter((a) => a.status === 'AVAILABLE').length,
    assigned: state.assets.filter((a) => a.status === 'ASSIGNED').length,
    maintenance: state.assets.filter((a) => a.status === 'UNDER_MAINTENANCE').length,
    expired: state.assets.filter((a) => a.status === 'EXPIRED').length,
  };

  const pct = (n) => (counts.total ? `${((n / counts.total) * 100).toFixed(1)}%` : '0%');
  const firstName = (user?.name || 'there').split(/\s+/)[0];

  const kpis = [
    {
      label: 'Total Assets',
      value: counts.total,
      meta: `${state.categories.length} categories tracked`,
      icon: Box,
      to: '/assets',
    },
    {
      label: 'Available',
      value: counts.available,
      meta: counts.total ? `${pct(counts.available)} ready to deploy` : 'No hardware logged',
      icon: CheckCircle2,
      to: '/assets',
    },
    isStaffOrAdmin
      ? {
          label: 'Active Loans',
          value: state.assignments.length,
          meta: `${counts.assigned} units currently assigned`,
          icon: ArrowUpRight,
          to: '/assignments',
        }
      : {
          label: 'Categories',
          value: state.categories.length,
          meta: 'Equipment classifications',
          icon: Layers,
          to: '/categories',
        },
    isStaffOrAdmin
      ? {
          label: 'Employees',
          value: state.employees.length,
          meta: 'Registered custodians',
          icon: Users,
          to: '/employees',
        }
      : {
          label: 'In Maintenance',
          value: counts.maintenance,
          meta: `${counts.expired} marked expired`,
          icon: Box,
          to: '/assets',
        },
  ];

  return (
    <>
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Operations Ledger</div>
          <div className="page-title" role="heading" aria-level={1} aria-label={`Good day, ${firstName}.`}>
            <BlurText
              text={`Good day, ${firstName}.`}
              trigger="load"
              effect="focus"
              animateBy="words"
              delay={55}
              stepDuration={0.32}
              blur={5}
            />
          </div>
          <p className="page-subtitle">
            Live snapshot of your hardware inventory, status distribution, and active assignments.
          </p>
        </div>

        <ClickSpark sparkColor="#1d4ed8" sparkSize={8} sparkRadius={22} sparkCount={7} sparkWidth={1.5} duration={340} style={{ width: 'auto', height: 'auto', display: 'inline-block' }}>
          <Link to="/assets" className="btn btn-ink">
            <span>Open asset ledger</span>
            <ArrowRight size={14} />
          </Link>
        </ClickSpark>
      </div>

      {state.error && <div className="field-error">{state.error}</div>}

      <section className="kpi-grid" aria-label="Key metrics">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.label} to={item.to} className="rb-card--link">
              <SpotlightCard
                className="rb-card"
                theme="light"
                spotlightColor="#1d4ed8"
                intensity={0.14}
                borderGlow={0.55}
                spotlightSize={220}
              >
                <div className="kpi-card__top">
                  <span className="kpi-card__label">{item.label}</span>
                  <Icon size={15} strokeWidth={1.75} />
                </div>
                <div className="kpi-card__value">
                  {state.loading ? (
                    '—'
                  ) : (
                    <CountUp to={item.value} duration={0.85} mode="roll" easing="easeOut" trigger="load" />
                  )}
                </div>
                <div className="kpi-card__meta">{item.meta}</div>
              </SpotlightCard>
            </Link>
          );
        })}
      </section>

      <section className="meter-card" aria-label="Asset status distribution">
        <div className="user-chip__row">
          <span className="ledger-card__title">Fleet Status Distribution</span>
          <span className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
            {counts.total} units
          </span>
        </div>
        <div className="meter-bar" role="img" aria-label="Asset status breakdown bar">
          {counts.available > 0 && (
            <div className="meter-bar__seg--available" style={{ width: pct(counts.available) }} />
          )}
          {counts.assigned > 0 && (
            <div className="meter-bar__seg--assigned" style={{ width: pct(counts.assigned) }} />
          )}
          {counts.maintenance > 0 && (
            <div className="meter-bar__seg--under-maintenance" style={{ width: pct(counts.maintenance) }} />
          )}
          {counts.expired > 0 && (
            <div className="meter-bar__seg--expired" style={{ width: pct(counts.expired) }} />
          )}
        </div>
        <div className="meter-legend">
          <span className="meter-legend__item">
            <span className="status-pill__dot" style={{ background: 'var(--ok-dot)' }} />
            Available <strong className="mono">{counts.available}</strong>
          </span>
          <span className="meter-legend__item">
            <span className="status-pill__dot" style={{ background: 'var(--info-dot)' }} />
            Assigned <strong className="mono">{counts.assigned}</strong>
          </span>
          <span className="meter-legend__item">
            <span className="status-pill__dot" style={{ background: 'var(--warn-dot)' }} />
            Maintenance <strong className="mono">{counts.maintenance}</strong>
          </span>
          <span className="meter-legend__item">
            <span className="status-pill__dot" style={{ background: 'var(--danger-dot)' }} />
            Expired <strong className="mono">{counts.expired}</strong>
          </span>
        </div>
      </section>

      <section className="dashboard-split">
        <div className="ledger-card">
          <div className="ledger-card__head">
            <span className="ledger-card__title">Recent Assets</span>
            <Link to="/assets" className="btn btn-ghost btn-sm">
              View all
            </Link>
          </div>
          <div className="ledger-wrap">
            {state.assets.length === 0 && !state.loading ? (
              <div className="empty-state">
                <div className="empty-state__title">No assets registered yet</div>
                <div>Add categories and hardware records to populate the ledger.</div>
              </div>
            ) : (
              <table className="ledger-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Asset</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {state.assets.slice(0, 6).map((asset) => (
                    <tr key={asset.id}>
                      <td>
                        <span className="code-chip">{asset.assetCode}</span>
                      </td>
                      <td>
                        <div className="cell-primary">{asset.name}</div>
                        <div className="cell-secondary">
                          {asset.brand} · {asset.category?.name || 'Uncategorized'}
                        </div>
                      </td>
                      <td>
                        <StatusBadge status={asset.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="ledger-card">
          <div className="ledger-card__head">
            <span className="ledger-card__title">
              {isStaffOrAdmin ? 'Active Assignments' : 'Categories'}
            </span>
            <Link to={isStaffOrAdmin ? '/assignments' : '/categories'} className="btn btn-ghost btn-sm">
              Manage
            </Link>
          </div>
          <div className="ledger-wrap">
            {isStaffOrAdmin ? (
              state.assignments.length === 0 && !state.loading ? (
                <div className="empty-state">
                  <div className="empty-state__title">No active loans</div>
                  <div>All devices are currently unassigned or returned.</div>
                </div>
              ) : (
                <table className="ledger-table">
                  <thead>
                    <tr>
                      <th>Asset</th>
                      <th>Custodian</th>
                      <th>Since</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.assignments.slice(0, 6).map((item) => (
                      <tr key={item.id}>
                        <td>
                          <span className="code-chip">{item.asset?.assetCode}</span>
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
                      </tr>
                    ))}
                  </tbody>
                </table>
              )
            ) : state.categories.length === 0 && !state.loading ? (
              <div className="empty-state">
                <div className="empty-state__title">No categories yet</div>
              </div>
            ) : (
              <table className="ledger-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {state.categories.slice(0, 6).map((cat) => (
                    <tr key={cat.id}>
                      <td className="cell-primary">{cat.name}</td>
                      <td className="cell-secondary">{cat.description || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
