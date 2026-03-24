import { useState, FormEvent, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import VelaLogo from '../components/VelaLogo';

type AuthTab = 'password' | 'otp';

export default function RegisterPage() {
  const [tab, setTab] = useState<AuthTab>('password');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const { user, register, sendOtp, verifyOtp } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate('/', { replace: true });
    }
  }, [navigate, user]);

  const handlePasswordRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    setLoading(true);
    try {
      await register(email, password, fullName);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      await sendOtp(email, fullName);
      setOtpSent(true);
      setInfo('Verification code sent to your email');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send code');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      await verifyOtp(email, otpCode, fullName);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid verification code');
    } finally {
      setLoading(false);
    }
  };

  const switchTab = (t: AuthTab) => {
    setTab(t);
    setError('');
    setInfo('');
    setOtpSent(false);
    setOtpCode('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: 'var(--bg-base)' }}>
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-primary-500/8 rounded-full blur-[120px]" />
      </div>

      <div className="w-full max-w-md relative z-10 animate-slide-up">
        <div className="text-center mb-8">
          <div className="mx-auto mb-5 w-fit"><VelaLogo size={34} className="scale-[0.88] origin-center" /></div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-heading)' }}>Create your account</h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>Start building your AI-powered life system</p>
        </div>

        <div className="glass-card p-8 space-y-5">
          <div className="flex rounded-lg p-1" style={{ background: 'var(--bg-muted)' }}>
            <button
              onClick={() => switchTab('password')}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${tab === 'password' ? 'shadow-sm' : ''}`}
              style={{ background: tab === 'password' ? 'var(--bg-surface)' : 'transparent', color: tab === 'password' ? 'var(--text-heading)' : 'var(--text-muted)' }}
            >
              Password
            </button>
            <button
              onClick={() => switchTab('otp')}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${tab === 'otp' ? 'shadow-sm' : ''}`}
              style={{ background: tab === 'otp' ? 'var(--bg-surface)' : 'transparent', color: tab === 'otp' ? 'var(--text-heading)' : 'var(--text-muted)' }}
            >
              Email OTP
            </button>
          </div>

          {error && <div className="bg-red-500/10 border border-red-500/20 text-red-500 text-sm rounded-lg p-3">{error}</div>}
          {info && <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-sm rounded-lg p-3">{info}</div>}

          {tab === 'password' && (
            <form onSubmit={handlePasswordRegister} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-label)' }}>Full Name</label>
                <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field" placeholder="John Doe" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-label)' }}>Email</label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" placeholder="you@example.com" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-label)' }}>Password</label>
                <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input-field" placeholder="Min 8 characters" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-label)' }}>Confirm Password</label>
                <input type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="input-field" placeholder="Repeat password" />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                    Creating account...
                  </span>
                ) : 'Create Account'}
              </button>
            </form>
          )}

          {tab === 'otp' && !otpSent && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-label)' }}>Full Name</label>
                <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field" placeholder="John Doe (optional)" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-label)' }}>Email</label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" placeholder="you@example.com" />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                    Sending code...
                  </span>
                ) : 'Send Verification Code'}
              </button>
            </form>
          )}

          {tab === 'otp' && otpSent && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-label)' }}>Verification Code</label>
                <input
                  type="text"
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="input-field text-center text-2xl tracking-[0.5em] font-mono"
                  placeholder="000000"
                  maxLength={6}
                  autoFocus
                />
                <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
                  Sent to {email} ·{' '}
                  <button type="button" onClick={() => { setOtpSent(false); setOtpCode(''); setInfo(''); }} className="text-primary-500 hover:text-primary-400">
                    Change email
                  </button>
                </p>
              </div>
              <button type="submit" disabled={loading || otpCode.length !== 6} className="btn-primary w-full">
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                    Verifying...
                  </span>
                ) : 'Verify & Create Account'}
              </button>
              <button type="button" onClick={handleSendOtp} disabled={loading} className="w-full text-sm font-medium py-2 transition-colors" style={{ color: 'var(--text-muted)' }}>
                Resend code
              </button>
            </form>
          )}

          <p className="text-sm text-center" style={{ color: 'var(--text-muted)' }}>
            Already have an account?{' '}
            <Link to="/login" className="text-primary-500 hover:text-primary-400 font-medium">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
