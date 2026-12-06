import React, { useState } from 'react';
import {
  Briefcase,
  Building2,
  CarFront,
  CheckCircle2,
  Headphones,
  LogIn,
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
  loading,
  error,
}: {
  onGoogleSignIn: () => Promise<void>;
  loading: boolean;
  error: string | null;
}) {
  return (
    <div className="min-h-screen bg-[#F4F8FF] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-2xl border border-blue-100 shadow-lg p-8 space-y-6">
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

        <div className="rounded-xl bg-[#F4F8FF] border border-blue-100 p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0A2540]">
            <UserCheck className="w-4 h-4 text-[#0B5FFF]" />
            <span>Simulated Showroom Prototype</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Sign in with your Google account to verify access, then choose your showroom role
            (Sales Executive, Showroom Manager, Customer Relations, or Admin). All showroom
            records are synthetic demo data.
          </p>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={onGoogleSignIn}
          disabled={loading}
          className="w-full flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl bg-[#0B5FFF] text-white text-sm font-semibold hover:bg-[#094ED0] disabled:opacity-60 transition-colors cursor-pointer shadow-sm"
        >
          <LogIn className="w-4 h-4" />
          {loading ? 'Signing in with Google...' : 'Continue with Google Sign-In'}
        </button>

        <div className="text-center text-xs text-slate-400">
          Protected by Firebase Authentication & Server-Verified AI Endpoints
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
