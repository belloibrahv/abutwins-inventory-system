'use client';

import React, { useState, useTransition } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { isMfaEnabled, MFA_DEMO_OTP } from '@/lib/persist';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});
type LoginForm = z.infer<typeof loginSchema>;

const DEMO_ACCOUNTS = [
  { role: 'CEO', email: 'admin@abutwins.com', color: 'bg-blue-600' },
  { role: 'Branch Manager', email: 'manager@abutwins.com', color: 'bg-emerald-600' },
  { role: 'Cashier', email: 'cashier@abutwins.com', color: 'bg-violet-600' },
  { role: 'Auditor', email: 'auditor@abutwins.com', color: 'bg-amber-600' },
  { role: 'Accountant', email: 'accounts@abutwins.com', color: 'bg-pink-600' },
];

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '/';
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();
  const [otpStep, setOtpStep] = useState(false);
  const [otp, setOtp] = useState('');

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const finishLogin = () => {
    router.push(callbackUrl);
    router.refresh();
  };

  const onSubmit = (data: LoginForm) => {
    setError('');
    startTransition(async () => {
      const result = await signIn('credentials', {
        email: data.email,
        password: data.password,
        redirect: false,
      });
      if (result?.error) {
        setError('Invalid credentials. Please check your email and password.');
        return;
      }
      if (isMfaEnabled()) {
        setOtpStep(true);
        return;
      }
      finishLogin();
    });
  };

  const confirmOtp = () => {
    if (otp.trim() !== MFA_DEMO_OTP) {
      setError('Invalid OTP. Demo code is 202626.');
      return;
    }
    setError('');
    finishLogin();
  };

  const fillDemo = (email: string) => {
    setValue('email', email);
    setValue('password', 'abutwins2026');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Ambient glow */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-indigo-500/15 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-xl shadow-blue-500/30 mb-4">
            <span className="material-symbols-rounded text-white text-3xl">inventory_2</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Abu Twins ATEOP</h1>
          <p className="text-sm text-slate-400 mt-1">Enterprise Operations Platform</p>
        </div>

        {/* Card */}
        <div className="bg-white/8 backdrop-blur-xl border border-white/12 rounded-3xl p-8 shadow-2xl">
          <h2 className="text-lg font-semibold text-white mb-1">Sign in to your workspace</h2>
          <p className="text-xs text-slate-400 mb-6">Use your work email or contact your administrator</p>

          {error && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center gap-2.5">
              <span className="material-symbols-rounded text-red-400 text-lg">error</span>
              <p className="text-sm text-red-300">{error}</p>
            </div>
          )}

          {otpStep ? (
            <div className="space-y-4">
              <p className="text-sm text-slate-300">Enter the 6-digit email OTP to finish signing in.</p>
              <input
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="202626"
                className="w-full px-4 py-3 bg-white/8 border border-white/15 rounded-xl text-white text-center tracking-[0.4em] font-mono text-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
              <p className="text-[11px] text-slate-500 text-center">Demo OTP: {MFA_DEMO_OTP}</p>
              <button
                type="button"
                onClick={confirmOtp}
                className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-xl"
              >
                Verify OTP
              </button>
            </div>
          ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300">Work Email</label>
              <div className="relative">
                <span className="material-symbols-rounded absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg">mail</span>
                <input
                  {...register('email')}
                  type="email"
                  autoComplete="email"
                  placeholder="you@abutwins.com"
                  className="w-full pl-10 pr-4 py-3 bg-white/8 border border-white/15 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-400/50 transition-all"
                />
              </div>
              {errors.email && <p className="text-xs text-red-400">{errors.email.message}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300">Password</label>
              <div className="relative">
                <span className="material-symbols-rounded absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg">lock</span>
                <input
                  {...register('password')}
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 bg-white/8 border border-white/15 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-400/50 transition-all"
                />
              </div>
              {errors.password && <p className="text-xs text-red-400">{errors.password.message}</p>}
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold rounded-xl transition-all shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed mt-2"
            >
              {isPending ? (
                <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Signing in...</>
              ) : (
                <><span className="material-symbols-rounded text-lg">login</span>Sign In</>
              )}
            </button>
          </form>
          )}

          {/* Demo accounts */}
          <div className="mt-6 pt-6 border-t border-white/10">
            <p className="text-xs text-slate-500 mb-3 text-center">Quick access — Demo accounts (password: abutwins2026)</p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  onClick={() => fillDemo(acc.email)}
                  type="button"
                  className="px-3 py-2 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition-all text-left group"
                >
                  <div className={`w-2 h-2 rounded-full ${acc.color} mb-1`} />
                  <p className="text-xs font-semibold text-slate-300 group-hover:text-white">{acc.role}</p>
                  <p className="text-[10px] text-slate-500 truncate">{acc.email}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-slate-600 mt-6">
          © 2026 TechVaults Nigeria · Abu Twins Enterprise Operations
        </p>
      </div>
    </div>
  );
}
