import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { HiOutlineAcademicCap, HiOutlineMail, HiOutlineLockClosed, HiOutlineEye, HiOutlineEyeOff } from 'react-icons/hi';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: 'admin@college.edu', password: 'Admin@123' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.email || !form.password) {
      setError('Please enter both email and password.');
      return;
    }
    setLoading(true);
    try {
      await login(form.email.trim(), form.password);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err) {
      const msg = err.message || 'Login failed. Please check your credentials.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-left">
        <div className="login-left-content">
          <div className="login-brand">
            <div className="login-brand-icon"><HiOutlineAcademicCap /></div>
            <span>EduAdmin</span>
          </div>
          <h1>College Management<br /><span className="accent">Portal</span></h1>
          <p className="login-tagline">
            A unified platform to manage students, faculty, attendance, fees, examinations and more — all in one place.
          </p>
          <div className="login-features">
            <div className="login-feature"><span className="feature-dot" /> Real-time dashboard & analytics</div>
            <div className="login-feature"><span className="feature-dot" /> Complete student & faculty records</div>
            <div className="login-feature"><span className="feature-dot" /> Attendance, fees & exam tracking</div>
            <div className="login-feature"><span className="feature-dot" /> Secure admin access</div>
          </div>
        </div>
        <div className="login-left-footer">
          <p>© {new Date().getFullYear()} EduAdmin College Management Portal</p>
        </div>
        <div className="login-decor login-decor-1" />
        <div className="login-decor login-decor-2" />
      </div>

      <div className="login-right">
        <div className="login-card">
          <div className="login-card-header">
            <div className="login-card-badge">Admin Portal</div>
            <h2>Sign in to your account</h2>
            <p>Enter your credentials to access the dashboard.</p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label htmlFor="email">Email address</label>
              <div className="input-wrap">
                <span className="input-icon"><HiOutlineMail /></span>
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="admin@college.edu"
                  value={form.email}
                  onChange={handleChange}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div className="input-wrap">
                <span className="input-icon"><HiOutlineLockClosed /></span>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={handleChange}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="input-toggle"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <HiOutlineEyeOff /> : <HiOutlineEye />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
              {loading ? <span className="btn-spinner" /> : null}
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="login-demo">
            <p className="login-demo-title">Demo credentials</p>
            <p><span>Email:</span> admin@college.edu</p>
            <p><span>Password:</span> Admin@123</p>
            <p className="login-demo-note">Run <code>npm run seed</code> in the backend to create the admin account.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
