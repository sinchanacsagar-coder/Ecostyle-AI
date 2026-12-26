import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Leaf, Lock, Mail, Phone, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import heroBanner from '../assets/hero-banner.jpg';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user =
        mode === 'login'
          ? await login(email, password)
          : await register({ name, email, password, phone: phone || undefined });
      showToast(`Welcome, ${user.name}!`, 'success');
      navigate(user.role === 'admin' ? '/admin' : '/');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Authentication failed. Please check your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-5xl items-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid w-full overflow-hidden rounded-3xl border border-cream-300 bg-white shadow-soft md:grid-cols-2">
        <div className="relative hidden md:block">
          <img
            src={heroBanner}
            alt="EcoStyle AI fashion editorial"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-forest-900/80 via-forest-900/20 to-transparent p-8 flex flex-col justify-end text-white">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
              <Leaf className="h-3.5 w-3.5 text-sage-200" /> EcoStyle AI
            </span>
            <h2 className="mt-3 font-display text-3xl font-semibold leading-tight">
              Conscious style starts with informed choices.
            </h2>
          </div>
        </div>

        <div className="p-8 sm:p-10">
          <h1 className="font-display text-3xl font-semibold text-forest-900">
            {mode === 'login' ? 'Welcome Back' : 'Create Account'}
          </h1>
          <p className="mt-1.5 text-sm text-forest-700/75">
            {mode === 'login'
              ? 'Sign in to access your wishlist, cart, saved try-ons, and order tracking.'
              : 'Join EcoStyle AI to shop thoughtfully and track your orders.'}
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label className="text-xs font-semibold text-forest-800">Full Name</label>
                <div className="relative mt-1">
                  <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-forest-700/50" />
                  <input
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Asha Verma"
                    className="input-field pl-10"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-forest-800">Email Address</label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-forest-700/50" />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-field pl-10"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label className="text-xs font-semibold text-forest-800">Phone (Optional)</label>
                <div className="relative mt-1">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-forest-700/50" />
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 90000 00000"
                    className="input-field pl-10"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-forest-800">Password</label>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-forest-700/50" />
                <input
                  required
                  type="password"
                  minLength={mode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter password'}
                  className="input-field pl-10"
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-forest-700/80">
            {mode === 'login' ? (
              <>
                New to EcoStyle AI?{' '}
                <Link to="/register" className="font-semibold text-forest-900 underline underline-offset-2">
                  Create an account
                </Link>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <Link to="/login" className="font-semibold text-forest-900 underline underline-offset-2">
                  Sign in
                </Link>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
