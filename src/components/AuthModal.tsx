import React, { useState } from 'react';
import { Lock, Mail, ShieldAlert, UserCheck, UserPlus, X } from 'lucide-react';
import { Lang } from '../courtRules';

interface AuthModalProps {
  open: boolean;
  lang: Lang;
  onClose: () => void;
  onPasswordAuth: (mode: 'login' | 'register', username: string, password: string, displayName: string) => Promise<void>;
  onGoogleLogin: () => Promise<void>;
  onFacebookLogin: () => Promise<void>;
  onGuestLogin: (guestName: string) => Promise<void>;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  lang,
  onClose,
  onPasswordAuth,
  onGoogleLogin,
  onFacebookLogin,
  onGuestLogin,
}) => {
  const [tab, setTab] = useState<'login' | 'register' | 'guest'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [guestName, setGuestName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const copy =
    lang === 'bn'
      ? {
          title: 'প্লেয়ার অ্যাকাউন্ট',
          sub: 'অনলাইন PvP র‍্যাঙ্কিং, শপ আইটেম ও ক্যারেক্টার সেভ করতে সাইন ইন করুন',
          signInTab: 'লগইন',
          registerTab: 'নতুন অ্যাকাউন্ট',
          guestTab: 'গেস্ট মোড',
          usernameLabel: 'ইউজারনেম অথবা ইমেইল',
          usernamePh: 'যেমন: rafi_bd99',
          displayLabel: 'প্রদর্শিত নাম (গেমে দেখাবে)',
          displayPh: 'যেমন: Rafi Smash',
          passwordLabel: 'পাসওয়ার্ড',
          passwordPh: 'কমপক্ষে ৬ অক্ষর',
          submitLogin: 'লগইন করুন',
          submitRegister: 'অ্যাকাউন্ট তৈরি করুন',
          guestLabel: 'গেস্ট নিকনেম (ঐচ্ছিক)',
          guestPh: 'যেমন: CourtGuest',
          submitGuest: 'গেস্ট হিসেবে খেলুন',
          orDivider: 'অথবা সোশ্যাল অ্যাকাউন্ট',
          googleBtn: 'Gmail / Google দিয়ে লগইন',
          facebookBtn: 'Facebook দিয়ে লগইন',
        }
      : {
          title: 'Player Account',
          sub: 'Sign in to save characters, shop gear, crate rewards & ELO rankings',
          signInTab: 'Sign In',
          registerTab: 'Create Account',
          guestTab: 'Play as Guest',
          usernameLabel: 'Username or Email',
          usernamePh: 'e.g. rafi_bd99',
          displayLabel: 'In-Game Display Name',
          displayPh: 'e.g. Rafi Smash',
          passwordLabel: 'Password',
          passwordPh: 'At least 6 characters',
          submitLogin: 'Sign In',
          submitRegister: 'Create Account',
          guestLabel: 'Guest Nickname (optional)',
          guestPh: 'e.g. CourtGuest',
          submitGuest: 'Continue as Guest',
          orDivider: 'Or Social Sign-In',
          googleBtn: 'Continue with Gmail / Google',
          facebookBtn: 'Continue with Facebook',
        };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (tab === 'guest') {
        await onGuestLogin(guestName.trim());
      } else {
        await onPasswordAuth(tab, username.trim(), password, displayName.trim());
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const runSocial = async (fn: () => Promise<void>) => {
    setError('');
    setBusy(true);
    try {
      await fn();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
    >
      <div className="max-w-md w-full bg-[#0f1d36] text-white border border-slate-700 rounded-2xl p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold font-display">{copy.title}</h2>
            <p className="mt-1 text-xs text-slate-300">{copy.sub}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Auth mode tabs */}
        <div className="mt-5 grid grid-cols-3 gap-1 bg-slate-900/80 p-1 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError('');
            }}
            className={`py-2 px-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              tab === 'login' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            {copy.signInTab}
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setError('');
            }}
            className={`py-2 px-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              tab === 'register' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            {copy.registerTab}
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('guest');
              setError('');
            }}
            className={`py-2 px-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              tab === 'guest' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            {copy.guestTab}
          </button>
        </div>

        {error ? (
          <div className="mt-4 bg-rose-500/15 border border-rose-400/40 rounded-xl px-3.5 py-2.5 text-xs text-rose-200 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        ) : null}

        <form onSubmit={handleFormSubmit} className="mt-4 space-y-3.5">
          {tab === 'guest' ? (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1" htmlFor="auth-guest-name">
                {copy.guestLabel}
              </label>
              <input
                id="auth-guest-name"
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder={copy.guestPh}
                maxLength={24}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-400"
              />
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1" htmlFor="auth-username">
                  {copy.usernameLabel}
                </label>
                <input
                  id="auth-username"
                  type="text"
                  required
                  minLength={3}
                  maxLength={36}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={copy.usernamePh}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-400"
                />
              </div>

              {tab === 'register' ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1" htmlFor="auth-display">
                    {copy.displayLabel}
                  </label>
                  <input
                    id="auth-display"
                    type="text"
                    maxLength={24}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder={copy.displayPh}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
              ) : null}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1" htmlFor="auth-password">
                  {copy.passwordLabel}
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    maxLength={64}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={copy.passwordPh}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-400"
                  />
                  <Lock className="w-4 h-4 text-slate-500 absolute right-3.5 top-3" />
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={busy}
            data-testid="auth-submit-btn"
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            {tab === 'register' ? <UserPlus className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
            <span>
              {tab === 'login' ? copy.submitLogin : tab === 'register' ? copy.submitRegister : copy.submitGuest}
            </span>
          </button>
        </form>

        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-800" />
          <span className="text-[11px] font-semibold text-slate-400">{copy.orDivider}</span>
          <div className="h-px flex-1 bg-slate-800" />
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => runSocial(onGoogleLogin)}
            className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 text-sm font-bold flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
          >
            <Mail className="w-4 h-4 text-rose-600" />
            <span>{copy.googleBtn}</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => runSocial(onFacebookLogin)}
            className="w-full py-2.5 px-4 rounded-xl bg-[#1877F2] hover:bg-[#166fe5] text-white text-sm font-bold flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
          >
            <span className="w-4 h-4 rounded-full bg-white text-[#1877F2] font-extrabold text-xs inline-flex items-center justify-center">
              f
            </span>
            <span>{copy.facebookBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
