import React, { useState } from 'react';
import {
  Briefcase,
  Building2,
  CarFront,
  CheckCircle2,
  Headphones,
  LogIn,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { ShowroomUser, UserRole } from '../types/crm';
import { Modal } from './CommonUI';

const ROLE_OPTIONS: Array<{
  role: UserRole;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    role: 'Sales Executive',
    title: 'Sales Executive',
    description: 'Manage your assigned leads, schedule test drives, and close vehicle deals.',
    icon: Briefcase,
  },
  {
    role: 'Showroom Manager',
    title: 'Showroom Manager',
    description: 'Full showroom visibility across all executives plus discount approval authority.',
    icon: Building2,
  },
  {
    role: 'Customer Relations',
    title: 'Customer Relations',
    description: 'Coordinate test drives, customer feedback, and post-sales service visits.',
    icon: Headphones,
  },
  {
    role: 'Admin',
    title: 'Showroom Admin',
    description: 'Manage vehicle catalog, inventory stock levels, and showroom team users.',
    icon: ShieldCheck,
  },
];

export function SignInScreen({
  onGoogleSignIn,
  onEmailSignIn,
  onEmailSignUp,
  onPasswordReset,
  loading,
  error,
  notice,
}: {
  onGoogleSignIn: () => Promise<void>;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEmailSignUp: (name: string, email: string, password: string) => Promise<void>;
  onPasswordReset: (email: string) => Promise<void>;
  loading: boolean;
  error: string | null;
  notice: string | null;
}) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'signin') {
      await onEmailSignIn(email, password);
    } else {
      await onEmailSignUp(name, email, password);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F8FF] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-2xl border border-blue-100 shadow-lg p-8 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#0B5FFF] text-white flex items-center justify-center shadow-sm">
            <CarFront className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#0A2540] tracking-tight">DriveIQ CRM</h1>
            <p className="text-xs text-slate-500">
              Automotive Showroom Analytics & Pipeline
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-[#F4F8FF] border border-blue-100 p-3.5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0A2540]">
            <UserCheck className="w-4 h-4 text-[#0B5FFF]" />
            <span>Simulated Showroom Prototype</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Sign in with Google or Email &amp; Password to verify access, then choose your
            showroom role. All showroom records are synthetic demo data.
          </p>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        {notice && (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-700">
            {notice}
          </div>
        )}

        <button
          type="button"
          onClick={onGoogleSignIn}
          disabled={loading}
          className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#0B5FFF] text-white text-sm font-semibold hover:bg-[#094ED0] disabled:opacity-60 transition-colors cursor-pointer shadow-sm"
        >
          <LogIn className="w-4 h-4" />
          {loading ? 'Signing in...' : 'Continue with Google Sign-In'}
        </button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-blue-100" />
          <span className="mx-3 text-[11px] font-medium text-slate-400">
            or continue with email
          </span>
          <div className="flex-grow border-t border-blue-100" />
        </div>

        <div className="flex rounded-lg bg-[#F4F8FF] p-1 border border-blue-100">
          <button
            type="button"
            onClick={() => setMode('signin')}
            className={`flex-1 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'signin'
                ? 'bg-white text-[#0A2540] shadow-xs'
                : 'text-slate-500 hover:text-[#0A2540]'
            }`}
          >
            Email Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`flex-1 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'signup'
                ? 'bg-white text-[#0A2540] shadow-xs'
                : 'text-slate-500 hover:text-[#0A2540]'
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          {mode === 'signup' && (
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">Full Name</label>
              <input
                type="text"
                required
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Anil Sharma"
                className="w-full px-3 py-2 rounded-lg border border-blue-100 text-[#0A2540] focus:outline-none focus:border-[#0B5FFF]"
              />
            </div>
          )}

          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">Email Address</label>
            <input
              type="email"
              required
              maxLength={160}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3 py-2 rounded-lg border border-blue-100 text-[#0A2540] focus:outline-none focus:border-[#0B5FFF]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-semibold text-[#0A2540]">Password</label>
              {mode === 'signin' && (
                <button
                  type="button"
                  onClick={() => onPasswordReset(email)}
                  disabled={loading}
                  className="text-[11px] font-medium text-[#0B5FFF] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full px-3 py-2 rounded-lg border border-blue-100 text-[#0A2540] focus:outline-none focus:border-[#0B5FFF]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0A2540] text-white text-xs font-semibold hover:bg-[#13385E] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5" />
            {mode === 'signin' ? 'Sign In with Email' : 'Create Account & Verify Email'}
          </button>
        </form>

        <div className="text-center text-xs text-slate-400">
          Protected by Firebase Authentication &amp; Server-Verified AI Endpoints
        </div>
      </div>
    </div>
  );
}

export function VerifyEmailScreen({
  email,
  loading,
  error,
  notice,
  onCheckVerified,
  onResendVerification,
  onSignOut,
}: {
  email: string;
  loading: boolean;
  error: string | null;
  notice: string | null;
  onCheckVerified: () => Promise<void>;
  onResendVerification: () => Promise<void>;
  onSignOut: () => Promise<void>;
}) {
  return (
    <div className="min-h-screen bg-[#F4F8FF] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-2xl border border-blue-100 shadow-lg p-8 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#E8F1FF] text-[#0B5FFF] flex items-center justify-center">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#0A2540]">Verify Your Email</h1>
            <p className="text-xs text-slate-500 truncate">{email}</p>
          </div>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          We sent a verification link to your inbox. Please click the link in that email to
          verify your address, then click <strong>I&apos;ve Verified — Continue</strong>.
        </p>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        {notice && (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-700">
            {notice}
          </div>
        )}

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onCheckVerified}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ED0] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {loading ? 'Checking...' : "I've Verified — Continue"}
          </button>

          <button
            type="button"
            onClick={onResendVerification}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F4F8FF] border border-blue-100 text-[#0A2540] text-xs font-semibold hover:bg-[#E8F1FF] disabled:opacity-60 cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5 text-[#0B5FFF]" />
            Resend Verification Email
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-red-600 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out &amp; use a different account
          </button>
        </div>
      </div>
    </div>
  );
}

export function RolePickerModal({
  open,
  onClose,
  canClose,
  userEmail,
  userName,
  currentRole,
  currentExecId,
  executives,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  canClose: boolean;
  userEmail: string;
  userName: string;
  currentRole: UserRole;
  currentExecId: string;
  executives: ShowroomUser[];
  onConfirm: (role: UserRole, execId: string) => void;
}) {
  const [selectedRole, setSelectedRole] = useState<UserRole>(currentRole);
  const [selectedExec, setSelectedExec] = useState<string>(currentExecId);

  return (
    <Modal
      open={open}
      onClose={canClose ? onClose : () => {}}
      title="Select Showroom Workspace Role"
      subtitle={`Signed in as ${userName} (${userEmail})`}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ROLE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = selectedRole === opt.role;
            return (
              <button
                key={opt.role}
                type="button"
                onClick={() => setSelectedRole(opt.role)}
                className={`text-left p-4 rounded-xl border transition-colors cursor-pointer space-y-2 ${
                  active
                    ? 'bg-[#E8F1FF] border-[#0B5FFF] ring-1 ring-[#0B5FFF]'
                    : 'bg-white border-blue-100 hover:bg-[#F4F8FF]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        active ? 'bg-[#0B5FFF] text-white' : 'bg-[#F4F8FF] text-[#0B5FFF]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-sm font-semibold text-[#0A2540]">{opt.title}</span>
                  </div>
                  {active && <CheckCircle2 className="w-4 h-4 text-[#0B5FFF]" />}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{opt.description}</p>
              </button>
            );
          })}
        </div>

        {selectedRole === 'Sales Executive' && (
          <div className="rounded-xl bg-[#F4F8FF] border border-blue-100 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0A2540]">
              <Users className="w-4 h-4 text-[#0B5FFF]" />
              <span>Act as Sales Executive Profile</span>
            </div>
            <p className="text-xs text-slate-600">
              Sales Executives only see leads, test drives, and deals assigned to their own
              queue. Choose which executive portfolio to view:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {executives.map((exec) => (
                <button
                  key={exec.id}
                  type="button"
                  onClick={() => setSelectedExec(exec.id)}
                  className={`px-3 py-2 rounded-lg border text-xs font-medium text-left transition-colors cursor-pointer ${
                    selectedExec === exec.id
                      ? 'bg-[#0B5FFF] text-white border-[#0B5FFF]'
                      : 'bg-white text-[#0A2540] border-blue-100 hover:bg-[#E8F1FF]'
                  }`}
                >
                  {exec.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-blue-100">
          {canClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-blue-100 text-xs font-medium text-[#0A2540] hover:bg-[#F4F8FF] cursor-pointer"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            onClick={() => onConfirm(selectedRole, selectedExec)}
            className="px-5 py-2 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ED0] transition-colors cursor-pointer"
          >
            Enter {selectedRole} Workspace
          </button>
        </div>
      </div>
    </Modal>
  );
}
