import React, { useEffect, useMemo, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { RotateCcw, X } from 'lucide-react';
import {
  auth,
  googleProvider,
  loadUserProfile,
  saveUserProfile,
  testConnection,
} from './lib/firebase';
import { useCrmStore } from './store/useCrmStore';
import { AppSection, Lead, ReportTab, UserRole } from './types/crm';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  RolePickerModal,
  SignInWindow,
  VerifyEmailWindow,
} from './components/AuthGate';
import { GlobalSearchResult, ShellLayout } from './components/ShellLayout';
import { AiCopilotDrawer } from './components/AiCopilotDrawer';
import { HomeDashboard } from './components/HomeDashboard';
import { LeadsModule } from './components/LeadsModule';
import { TestDrivesModule } from './components/TestDrivesModule';
import { DealsModule } from './components/DealsModule';
import { CustomersModule } from './components/CustomersModule';
import { VehiclesModule } from './components/VehiclesModule';
import { ReportsModule } from './components/ReportsModule';
import { DemoGuideModule } from './components/DemoGuideModule';

function formatAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : 'Authentication failed.';
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Email/Password).';
  }
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
    return 'Invalid email or password. Please check your credentials and try again.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Password should be at least 6 characters long.';
  }
  return raw;
}

function DriveIqApp() {
  const store = useCrmStore();
  const executives = useMemo(
    () => store.data.users.filter((u) => u.role === 'Sales Executive'),
    [store.data.users]
  );

  // Firebase Auth + Sign-In Window + Role Picker state
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [emailVerified, setEmailVerified] = useState(false);
  const [signInWindowOpen, setSignInWindowOpen] = useState(false);
  const [verifyWindowOpen, setVerifyWindowOpen] = useState(false);
  const [signInLoading, setSignInLoading] = useState(false);
  const [signInError, setSignInError] = useState<string | null>(null);
  const [signInNotice, setSignInNotice] = useState<string | null>(null);

  const [rolePicked, setRolePicked] = useState(false);
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [role, setRole] = useState<UserRole>('Showroom Manager');
  const [activeExecId, setActiveExecId] = useState<string>('exec_1');

  // Navigation & Deep Links
  const [activeSection, setActiveSection] = useState<AppSection>('home');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [activeReportTab, setActiveReportTab] = useState<ReportTab>('sources');

  // Quick-Create triggers & drawers
  const [newLeadTrigger, setNewLeadTrigger] = useState(false);
  const [newTestDriveTrigger, setNewTestDriveTrigger] = useState(false);
  const [prefillTestDriveLead, setPrefillTestDriveLead] = useState<Lead | null>(null);
  const [newDealTrigger, setNewDealTrigger] = useState(false);
  const [newCustomerTrigger, setNewCustomerTrigger] = useState(false);
  const [newServiceTrigger, setNewServiceTrigger] = useState(false);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);

  useEffect(() => {
    testConnection();
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setEmailVerified(Boolean(user?.emailVerified));
      if (user && user.emailVerified) {
        setSignInWindowOpen(false);
        setVerifyWindowOpen(false);
        try {
          const saved = await loadUserProfile(user.uid);
          if (saved) {
            setRole(saved.selectedRole);
            setActiveExecId(saved.selectedExecutiveId);
          }
        } catch {
          // Non-fatal if first-time profile isn't created yet
        }
        setRoleModalOpen(true);
      } else if (user && !user.emailVerified) {
        setSignInWindowOpen(false);
        setVerifyWindowOpen(true);
        setRolePicked(false);
        setRoleModalOpen(false);
      } else {
        setSignInWindowOpen(true);
        setVerifyWindowOpen(false);
        setRolePicked(false);
        setRoleModalOpen(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const handleOpenSignInWindow = () => {
    setSignInError(null);
    setSignInNotice(null);
    if (firebaseUser && !emailVerified) {
      setVerifyWindowOpen(true);
    } else {
      setSignInWindowOpen(true);
    }
  };

  const handleOpenAiCopilot = () => {
    if (!firebaseUser) {
      setSignInError(null);
      setSignInNotice('Sign in to unlock Ask AI Copilot and showroom insights.');
      setSignInWindowOpen(true);
      return;
    }
    if (!emailVerified) {
      setSignInError(null);
      setSignInNotice('Verify your email address to unlock Ask AI Copilot.');
      setVerifyWindowOpen(true);
      return;
    }
    setAiDrawerOpen(true);
  };

  const handleGoogleSignIn = async () => {
    setSignInLoading(true);
    setSignInError(null);
    setSignInNotice(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setSignInWindowOpen(false);
    } catch (err) {
      setSignInError(formatAuthError(err));
    } finally {
      setSignInLoading(false);
    }
  };

  const handleEmailSignIn = async (email: string, password: string) => {
    setSignInLoading(true);
    setSignInError(null);
    setSignInNotice(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setSignInWindowOpen(false);
    } catch (err) {
      setSignInError(formatAuthError(err));
    } finally {
      setSignInLoading(false);
    }
  };

  const handleEmailSignUp = async (name: string, email: string, password: string) => {
    setSignInLoading(true);
    setSignInError(null);
    setSignInNotice(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim().slice(0, 80) });
      }
      await sendEmailVerification(cred.user);
      setSignInNotice('Verification email sent. Please check your inbox.');
    } catch (err) {
      setSignInError(formatAuthError(err));
    } finally {
      setSignInLoading(false);
    }
  };

  const handlePasswordReset = async (email: string) => {
    if (!email.trim()) {
      setSignInError('Enter your email address first to receive a password reset link.');
      return;
    }
    setSignInLoading(true);
    setSignInError(null);
    setSignInNotice(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setSignInNotice(`Password reset link sent to ${email.trim()}.`);
    } catch (err) {
      setSignInError(formatAuthError(err));
    } finally {
      setSignInLoading(false);
    }
  };

  const handleCheckVerified = async () => {
    if (!auth.currentUser) return;
    setSignInLoading(true);
    setSignInError(null);
    setSignInNotice(null);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      if (auth.currentUser.emailVerified) {
        setFirebaseUser(auth.currentUser);
        setEmailVerified(true);
        setVerifyWindowOpen(false);
        setSignInWindowOpen(false);
        try {
          const saved = await loadUserProfile(auth.currentUser.uid);
          if (saved) {
            setRole(saved.selectedRole);
            setActiveExecId(saved.selectedExecutiveId);
          }
        } catch {
          // Non-fatal
        }
        setRoleModalOpen(true);
      } else {
        setSignInError('Email is not verified yet. Please click the verification link in your inbox.');
      }
    } catch (err) {
      setSignInError(formatAuthError(err));
    } finally {
      setSignInLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    setSignInLoading(true);
    setSignInError(null);
    setSignInNotice(null);
    try {
      await sendEmailVerification(auth.currentUser);
      setSignInNotice('Verification email resent. Please check your inbox or spam folder.');
    } catch (err) {
      setSignInError(formatAuthError(err));
    } finally {
      setSignInLoading(false);
    }
  };

  const handleConfirmRole = async (chosenRole: UserRole, chosenExecId: string) => {
    setRole(chosenRole);
    setActiveExecId(chosenExecId);
    setRolePicked(true);
    setRoleModalOpen(false);

    // Reset open record selection if switching into Sales Executive view
    setSelectedLeadId(null);
    setSelectedDealId(null);
    if (chosenRole === 'Customer Relations' && activeSection === 'deals') {
      setActiveSection('customers');
    }

    if (firebaseUser && emailVerified) {
      try {
        await saveUserProfile({
          uid: firebaseUser.uid,
          email: firebaseUser.email ?? 'operator@example.com',
          displayName: firebaseUser.displayName ?? 'Showroom Operator',
          selectedRole: chosenRole,
          selectedExecutiveId: chosenExecId,
        });
      } catch {
        // Error handler logs structured context
      }
    }
  };

  const handleSignOut = async () => {
    setSignInError(null);
    setSignInNotice(null);
    setAiDrawerOpen(false);
    await signOut(auth);
    setSignInWindowOpen(true);
  };

  const activeExecName = useMemo(
    () => executives.find((e) => e.id === activeExecId)?.name ?? 'Anil Sharma',
    [executives, activeExecId]
  );

  const actorName = useMemo(() => {
    if (role === 'Sales Executive') return activeExecName;
    if (role === 'Showroom Manager') return 'Meera Kapoor';
    if (role === 'Customer Relations') return 'Ritu Nair';
    return firebaseUser?.displayName || 'Sanjay Verma';
  }, [role, activeExecName, firebaseUser]);

  const handleNavigate = (sec: AppSection) => {
    setActiveSection(sec);
    setSelectedLeadId(null);
    setSelectedDealId(null);
    setSelectedCustomerId(null);
  };

  const handleQuickCreate = (
    kind: 'lead' | 'testDrive' | 'deal' | 'customer' | 'service'
  ) => {
    if (kind === 'lead') {
      setActiveSection('leads');
      setSelectedLeadId(null);
      setNewLeadTrigger(true);
    } else if (kind === 'testDrive') {
      setActiveSection('testDrives');
      setPrefillTestDriveLead(null);
      setNewTestDriveTrigger(true);
    } else if (kind === 'deal') {
      setActiveSection('deals');
      setSelectedDealId(null);
      setNewDealTrigger(true);
    } else if (kind === 'customer') {
      setActiveSection('customers');
      setSelectedCustomerId(null);
      setNewCustomerTrigger(true);
    } else {
      setActiveSection('customers');
      setSelectedCustomerId(null);
      setNewServiceTrigger(true);
    }
  };

  const handleSearchSelect = (res: GlobalSearchResult) => {
    if (res.type === 'lead') {
      setActiveSection('leads');
      setSelectedLeadId(res.id);
    } else if (res.type === 'customer') {
      setActiveSection('customers');
      setSelectedCustomerId(res.id);
    } else {
      setActiveSection('vehicles');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F4F8FF] flex items-center justify-center">
        <div className="text-xs font-medium text-[#0A2540]">Loading DriveIQ CRM...</div>
      </div>
    );
  }

  return (
    <>
      <ShellLayout
        activeSection={activeSection}
        onNavigate={handleNavigate}
        role={role}
        activeExecName={activeExecName}
        isSignedIn={Boolean(firebaseUser)}
        emailVerified={emailVerified}
        userEmail={firebaseUser?.email ?? ''}
        userName={firebaseUser?.displayName ?? 'Showroom User'}
        userPhotoUrl={firebaseUser?.photoURL}
        data={store.data}
        onSelectSearchResult={handleSearchSelect}
        onQuickCreate={handleQuickCreate}
        onOpenAiCopilot={handleOpenAiCopilot}
        onOpenSwitchRole={() => setRoleModalOpen(true)}
        onOpenSignInWindow={handleOpenSignInWindow}
        onSignOut={handleSignOut}
        onResetDemoData={store.resetDemoData}
      >
        {activeSection === 'home' && (
          <HomeDashboard
            data={store.data}
            role={role}
            activeExecId={activeExecId}
            onNavigate={handleNavigate}
            onOpenReport={(tab) => {
              setActiveReportTab(tab);
              setActiveSection('reports');
            }}
            onOpenRecord={(type, id) => {
              if (type === 'lead') {
                setActiveSection('leads');
                setSelectedLeadId(id);
              } else if (type === 'deal') {
                setActiveSection('deals');
                setSelectedDealId(id);
              } else if (type === 'customer') {
                setActiveSection('customers');
                setSelectedCustomerId(id);
              } else {
                setActiveSection('testDrives');
              }
            }}
            onQuickCreate={handleQuickCreate}
            onOpenAiCopilot={handleOpenAiCopilot}
          />
        )}

        {activeSection === 'leads' && (
          <LeadsModule
            store={store}
            role={role}
            activeExecId={activeExecId}
            actorName={actorName}
            selectedLeadId={selectedLeadId}
            onSelectLead={setSelectedLeadId}
            openNewTrigger={newLeadTrigger}
            onClearNewTrigger={() => setNewLeadTrigger(false)}
            onBookTestDriveForLead={(lead) => {
              setPrefillTestDriveLead(lead);
              setActiveSection('testDrives');
            }}
            onNavigateToDeal={(dealId) => {
              setActiveSection('deals');
              setSelectedDealId(dealId);
            }}
          />
        )}

        {activeSection === 'testDrives' && (
          <TestDrivesModule
            store={store}
            role={role}
            activeExecId={activeExecId}
            prefillLead={prefillTestDriveLead}
            openNewTrigger={newTestDriveTrigger}
            onClearTriggers={() => {
              setNewTestDriveTrigger(false);
              setPrefillTestDriveLead(null);
            }}
          />
        )}

        {activeSection === 'deals' && (
          <DealsModule
            store={store}
            role={role}
            activeExecId={activeExecId}
            actorName={actorName}
            selectedDealId={selectedDealId}
            onSelectDeal={setSelectedDealId}
            openNewTrigger={newDealTrigger}
            onClearNewTrigger={() => setNewDealTrigger(false)}
            onOpenCustomer={(custId) => {
              setActiveSection('customers');
              setSelectedCustomerId(custId);
            }}
          />
        )}

        {activeSection === 'customers' && (
          <CustomersModule
            store={store}
            role={role}
            activeExecId={activeExecId}
            actorName={actorName}
            selectedCustomerId={selectedCustomerId}
            onSelectCustomer={setSelectedCustomerId}
            openNewCustomerTrigger={newCustomerTrigger}
            openNewServiceTrigger={newServiceTrigger}
            onClearTriggers={() => {
              setNewCustomerTrigger(false);
              setNewServiceTrigger(false);
            }}
            onNavigateToDeal={(dealId) => {
              setActiveSection('deals');
              setSelectedDealId(dealId);
            }}
          />
        )}

        {activeSection === 'vehicles' && <VehiclesModule store={store} role={role} />}

        {activeSection === 'reports' && (
          <ReportsModule
            data={store.data}
            role={role}
            activeExecId={activeExecId}
            activeTab={activeReportTab}
            onChangeTab={setActiveReportTab}
          />
        )}

        {activeSection === 'demoGuide' && (
          <DemoGuideModule
            role={role}
            onNavigate={handleNavigate}
            onOpenSwitchRole={() => setRoleModalOpen(true)}
            onOpenAiCopilot={handleOpenAiCopilot}
            onOpenNewLead={() => handleQuickCreate('lead')}
          />
        )}
      </ShellLayout>

      {/* Sign-In Window Modal */}
      <SignInWindow
        open={signInWindowOpen}
        onClose={() => {
          setSignInWindowOpen(false);
          setSignInError(null);
          setSignInNotice(null);
        }}
        isSignedIn={Boolean(firebaseUser)}
        currentEmail={firebaseUser?.email}
        onGoogleSignIn={handleGoogleSignIn}
        onEmailSignIn={handleEmailSignIn}
        onEmailSignUp={handleEmailSignUp}
        onPasswordReset={handlePasswordReset}
        loading={signInLoading}
        error={signInError}
        notice={signInNotice}
      />

      {/* Verify Email Window Modal */}
      <VerifyEmailWindow
        open={Boolean(firebaseUser && !emailVerified && verifyWindowOpen)}
        onClose={() => setVerifyWindowOpen(false)}
        email={firebaseUser?.email ?? ''}
        loading={signInLoading}
        error={signInError}
        notice={signInNotice}
        onCheckVerified={handleCheckVerified}
        onResendVerification={handleResendVerification}
        onSignOut={handleSignOut}
      />

      {/* Role Picker Modal */}
      <RolePickerModal
        open={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        canClose={!firebaseUser || rolePicked}
        isSignedIn={Boolean(firebaseUser)}
        userEmail={firebaseUser?.email ?? ''}
        userName={firebaseUser?.displayName ?? 'Showroom User'}
        currentRole={role}
        currentExecId={activeExecId}
        executives={executives}
        onConfirm={handleConfirmRole}
        onOpenSignInWindow={handleOpenSignInWindow}
      />

      {/* Ask AI Copilot Drawer */}
      <AiCopilotDrawer
        open={aiDrawerOpen}
        onClose={() => setAiDrawerOpen(false)}
        data={store.data}
        role={role}
        activeExecId={activeExecId}
      />

      {/* Undo Toast for Deletions */}
      {store.undoState && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0A2540] text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-3 text-xs border border-white/10">
          <span>{store.undoState.message}</span>
          <button
            type="button"
            onClick={store.applyUndo}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B5FFF] text-white font-semibold hover:bg-[#094ED0] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" /> Undo
          </button>
          <button
            type="button"
            onClick={store.dismissUndo}
            aria-label="Dismiss notification"
            className="text-blue-200 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <DriveIqApp />
    </ErrorBoundary>
  );
}
