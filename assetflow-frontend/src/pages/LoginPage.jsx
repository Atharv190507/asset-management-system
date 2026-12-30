import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import CursorGrid from '../components/reactbits/CursorGrid-JS-CSS/CursorGrid';
import BlurText from '../components/reactbits/BlurText-JS-CSS/BlurText';
import ClickSpark from '../components/reactbits/ClickSpark-JS-CSS/ClickSpark';
import Magnet from '../components/reactbits/Magnet-JS-CSS/Magnet';

const LIFECYCLE = [
  { num: '01', name: 'Catalog', sub: 'Categories & SKUs' },
  { num: '02', name: 'Register', sub: 'Serialized codes' },
  { num: '03', name: 'Assign', sub: 'Owner accountability' },
  { num: '04', name: 'Audit', sub: 'Status & returns' },
];

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in. Check your credentials and backend status.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-shell">
      <section className="login-canvas" aria-label="AssetFlow overview">
        <CursorGrid
          lightMode
          gridStyle="crosses"
          cellSize={48}
          color="#1d4ed8"
          gridColor="#a8a29e"
          gridOpacity={0.28}
          fillOpacity={0.05}
          radius={160}
          spotlight={0.5}
          clickPulse
          edgeFade={0.12}
        >
          <div className="login-canvas__inner">
            <div className="brand-mark">
              <span className="brand-mark__square">
                <ShieldCheck size={14} strokeWidth={2.2} />
              </span>
              <span>AssetFlow</span>
              <span className="version-tag">v4.1</span>
            </div>

            <div className="login-hero">
              <div className="login-eyebrow">IT Hardware Ledger</div>
              <div className="login-title" role="heading" aria-level={1} aria-label="Every device, accounted for.">
                <BlurText
                  text="Every device, accounted for."
                  trigger="load"
                  effect="focus"
                  animateBy="words"
                  delay={60}
                  stepDuration={0.38}
                  blur={6}
                />
              </div>
              <p className="login-desc">
                A calm, precise registry for internal equipment. Track serialized hardware, manage
                department ownership, and keep assignment history audit-ready.
              </p>
            </div>

            <div className="lifecycle-strip">
              {LIFECYCLE.map((step) => (
                <div key={step.num} className="lifecycle-step">
                  <div className="lifecycle-step__num">{step.num}</div>
                  <div className="lifecycle-step__name">{step.name}</div>
                  <div className="lifecycle-step__sub">{step.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </CursorGrid>
      </section>

      <section className="login-panel">
        <div className="login-form-box">
          <h2 className="login-form-box__title">Sign in</h2>
          <p className="login-form-box__sub">Enter your AssetFlow workspace credentials to continue.</p>

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="login-email">Work email</label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                placeholder="admin@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="login-password">Password</label>
              <div className="pw-wrap">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="pw-toggle"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {error && <div className="field-error" role="alert">{error}</div>}

            <ClickSpark sparkColor="#1d4ed8" sparkSize={8} sparkRadius={22} sparkCount={7} sparkWidth={1.5} duration={340} style={{ height: 'auto' }}>
              <Magnet padding={30} magnetStrength={8} maxOffset={3} style={{ display: 'block' }}>
                <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
                  <span>{submitting ? 'Signing in…' : 'Continue to workspace'}</span>
                  <ArrowRight size={15} />
                </button>
              </Magnet>
            </ClickSpark>
          </form>

          <div className="login-hint">
            <span>Spring Boot 4.1 · JWT Auth</span>
            <span className="mono">PORT :8081</span>
          </div>
        </div>
      </section>
    </div>
  );
}
