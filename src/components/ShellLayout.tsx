import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarClock,
  Car,
  CarFront,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Handshake,
  Home,
  LogIn,
  LogOut,
  Mail,
  Menu,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { AppSection, CrmDataset, UserRole } from '../types/crm';
import { formatINR } from '../utils/formatters';

export interface GlobalSearchResult {
  type: 'lead' | 'customer' | 'vehicle';
  id: string;
  title: string;
  subtitle: string;
}

export function ShellLayout({
  activeSection,
  onNavigate,
  role,
  activeExecName,
  isSignedIn,
  emailVerified,
  userEmail,
  userName,
  userPhotoUrl,
  data,
  onSelectSearchResult,
  onQuickCreate,
  onOpenAiCopilot,
  onOpenSwitchRole,
  onOpenSignInWindow,
  onSignOut,
  onResetDemoData,
  children,
}: {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  role: UserRole;
  activeExecName: string;
  isSignedIn: boolean;
  emailVerified: boolean;
  userEmail: string;
  userName: string;
  userPhotoUrl?: string | null;
  data: CrmDataset;
  onSelectSearchResult: (res: GlobalSearchResult) => void;
  onQuickCreate: (kind: 'lead' | 'testDrive' | 'deal' | 'customer' | 'service') => void;
  onOpenAiCopilot: () => void;
  onOpenSwitchRole: () => void;
  onOpenSignInWindow: () => void;
  onSignOut: () => void;
  onResetDemoData: () => void;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [newMenuOpen, setNewMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNewMenuOpen(false);
        setUserMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const navItems: Array<{
    id: AppSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    visible: boolean;
  }> = [
    { id: 'home', label: 'Home', icon: Home, visible: true },
    {
      id: 'leads',
      label: 'Leads',
      icon: UserPlus,
      visible: role !== 'Customer Relations' || true,
    },
    { id: 'testDrives', label: 'Test Drives', icon: CalendarClock, visible: true },
    {
      id: 'deals',
      label: 'Deals',
      icon: Handshake,
      visible: role !== 'Customer Relations',
    },
    { id: 'customers', label: 'Customers', icon: Users, visible: true },
    { id: 'vehicles', label: 'Vehicles', icon: Car, visible: true },
    { id: 'reports', label: 'Reports', icon: BarChart3, visible: true },
    { id: 'demoGuide', label: 'Demo Guide', icon: BookOpen, visible: true },
  ];

  const searchResults = useMemo<GlobalSearchResult[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: GlobalSearchResult[] = [];

    data.leads.forEach((l) => {
      const full = `${l.firstName} ${l.lastName}`.toLowerCase();
      if (full.includes(q) || l.phone.includes(q) || l.email.toLowerCase().includes(q)) {
        results.push({
          type: 'lead',
          id: l.id,
          title: `${l.firstName} ${l.lastName}`,
          subtitle: `Lead · ${l.status} · ${l.phone}`,
        });
      }
    });

    data.customers.forEach((c) => {
      const full = `${c.firstName} ${c.lastName}`.toLowerCase();
      if (full.includes(q) || c.phone.includes(q) || c.city.toLowerCase().includes(q)) {
        results.push({
          type: 'customer',
          id: c.id,
          title: `${c.firstName} ${c.lastName}`,
          subtitle: `Customer · ${c.city} · ${c.phone}`,
        });
      }
    });

    data.vehicles.forEach((v) => {
      if (
        v.name.toLowerCase().includes(q) ||
        v.fuel.toLowerCase().includes(q) ||
        v.bodyType.toLowerCase().includes(q)
      ) {
        results.push({
          type: 'vehicle',
          id: v.id,
          title: v.name,
          subtitle: `Vehicle · ${formatINR(v.exShowroomPrice)} · ${v.stock} in stock`,
        });
      }
    });

    return results.slice(0, 10);
  }, [searchQuery, data.leads, data.customers, data.vehicles]);

  const initials = userName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-[#F4F8FF] text-[#0A2540]">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0A2540]/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Navy Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen bg-[#0A2540] text-white flex flex-col shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[240px]'
        } ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
          <button
            type="button"
            onClick={() => {
              onNavigate('home');
              setMobileMenuOpen(false);
            }}
            className="flex items-center gap-2.5 text-left cursor-pointer min-w-0"
          >
            <div className="w-9 h-9 rounded-lg bg-[#0B5FFF] flex items-center justify-center shrink-0">
              <CarFront className="w-5 h-5 text-white" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-sm font-bold tracking-tight whitespace-nowrap truncate">
                  DriveIQ CRM
                </div>
                <div className="text-[11px] text-blue-200/80 whitespace-nowrap truncate">
                  Showroom Suite
                </div>
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:flex p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 py-4 px-2.5 space-y-1 overflow-y-auto">
          {navItems
            .filter((item) => item.visible)
            .map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileMenuOpen(false);
                  }}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#0B5FFF] text-white shadow-xs'
                      : 'text-blue-100/85 hover:bg-white/10 hover:text-white'
                  } ${collapsed ? 'justify-center px-0' : ''}`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
        </nav>

        {/* Bottom Role Pill / Switcher */}
        <div className="p-3 border-t border-white/10">
          <button
            type="button"
            onClick={onOpenSwitchRole}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 transition-colors text-left cursor-pointer ${
              collapsed ? 'justify-center' : ''
            }`}
            title="Switch User / Role"
          >
            <UserCheck className="w-4 h-4 text-blue-300 shrink-0" />
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-white truncate">{role}</div>
                <div className="text-[11px] text-blue-200/80 truncate">
                  {role === 'Sales Executive' ? activeExecName : 'Switch workspace'}
                </div>
              </div>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Lightning Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-blue-100 px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0 max-w-xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-lg text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Global Search */}
            <div className="relative flex-1">
              <div className="flex items-center gap-2 bg-[#F4F8FF] border border-blue-100 focus-within:border-[#0B5FFF] focus-within:bg-white rounded-lg px-3 py-2 transition-colors">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder="Search leads, customers, vehicles..."
                  className="w-full bg-transparent text-xs sm:text-sm text-[#0A2540] placeholder:text-slate-400 focus:outline-none"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSearchOpen(false);
                    }}
                    className="text-slate-400 hover:text-[#0A2540] cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono-num text-slate-500 bg-white border border-blue-100 rounded">
                    Ctrl+K
                  </kbd>
                )}
              </div>

              {searchOpen && searchQuery.trim().length > 0 && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white rounded-xl border border-blue-100 shadow-lg overflow-hidden z-50">
                  {searchResults.length === 0 ? (
                    <div className="px-4 py-3 text-xs text-slate-500">
                      No matching leads, customers, or vehicles found.
                    </div>
                  ) : (
                    <div className="max-h-72 overflow-y-auto divide-y divide-blue-50">
                      {searchResults.map((item) => (
                        <button
                          key={`${item.type}-${item.id}`}
                          type="button"
                          onClick={() => {
                            onSelectSearchResult(item);
                            setSearchOpen(false);
                            setSearchQuery('');
                          }}
                          className="w-full px-4 py-2.5 text-left hover:bg-[#F4F8FF] flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#0A2540] truncate">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {item.subtitle}
                            </div>
                          </div>
                          <span className="text-[11px] font-medium text-[#0B5FFF] capitalize shrink-0">
                            {item.type}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Top Bar Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Reset Demo Data */}
            <div className="relative">
              {confirmReset ? (
                <div className="flex items-center gap-1.5 bg-[#E8F1FF] border border-blue-200 rounded-lg px-2 py-1">
                  <span className="text-[11px] font-medium text-[#0A2540] whitespace-nowrap">
                    Reset all?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onResetDemoData();
                      setConfirmReset(false);
                    }}
                    className="px-2 py-1 rounded bg-[#0B5FFF] text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-2 py-1 rounded text-[11px] text-slate-600 hover:bg-white cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-blue-100 text-xs font-medium text-[#0A2540] hover:bg-[#F4F8FF] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#0B5FFF]" />
                  Reset demo data
                </button>
              )}
            </div>

            {/* + New Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNewMenuOpen((o) => !o);
                  setUserMenuOpen(false);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ED0] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {newMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-48 bg-white rounded-xl border border-blue-100 shadow-lg py-1.5 z-50">
                  <button
                    type="button"
                    onClick={() => {
                      onQuickCreate('lead');
                      setNewMenuOpen(false);
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#0A2540] hover:bg-[#F4F8FF] cursor-pointer"
                  >
                    + New Lead
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onQuickCreate('testDrive');
                      setNewMenuOpen(false);
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#0A2540] hover:bg-[#F4F8FF] cursor-pointer"
                  >
                    + Schedule Test Drive
                  </button>
                  {role !== 'Customer Relations' && (
                    <button
                      type="button"
                      onClick={() => {
                        onQuickCreate('deal');
                        setNewMenuOpen(false);
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#0A2540] hover:bg-[#F4F8FF] cursor-pointer"
                    >
                      + New Deal
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onQuickCreate('customer');
                      setNewMenuOpen(false);
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#0A2540] hover:bg-[#F4F8FF] cursor-pointer"
                  >
                    + New Customer
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onQuickCreate('service');
                      setNewMenuOpen(false);
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#0A2540] hover:bg-[#F4F8FF] cursor-pointer"
                  >
                    + Log Service Visit
                  </button>
                </div>
              )}
            </div>

            {/* Ask AI Copilot */}
            <button
              type="button"
              onClick={onOpenAiCopilot}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] border border-blue-200 text-xs font-semibold hover:bg-blue-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ask AI</span>
            </button>

            {/* Direct Sign-In Window Button when signed out or unverified */}
            {!isSignedIn ? (
              <button
                type="button"
                onClick={onOpenSignInWindow}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0A2540] text-white text-xs font-semibold hover:bg-[#13385E] transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            ) : !emailVerified ? (
              <button
                type="button"
                onClick={onOpenSignInWindow}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold hover:bg-amber-100 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Mail className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Verify Email</span>
              </button>
            ) : null}

            {/* User Avatar & Role Switch */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((o) => !o);
                  setNewMenuOpen(false);
                }}
                className="flex items-center gap-2 p-1 pr-2 rounded-lg hover:bg-[#F4F8FF] border border-transparent hover:border-blue-100 transition-colors cursor-pointer"
                aria-label="User menu"
              >
                {userPhotoUrl ? (
                  <img
                    src={userPhotoUrl}
                    alt={userName}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover border border-blue-200"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[#0A2540] text-white text-xs font-semibold flex items-center justify-center">
                    {initials || 'DQ'}
                  </div>
                )}
                <div className="hidden xl:block text-left">
                  <div className="text-xs font-semibold text-[#0A2540] leading-tight truncate max-w-[120px]">
                    {role === 'Sales Executive' ? activeExecName : userName}
                  </div>
                  <div className="text-[11px] text-[#0B5FFF] leading-tight">{role}</div>
                </div>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-64 bg-white rounded-xl border border-blue-100 shadow-lg py-2 z-50">
                  <div className="px-3.5 py-2 border-b border-blue-50">
                    <div className="text-xs font-semibold text-[#0A2540] truncate">
                      {isSignedIn ? userName : 'Demo Preview User'}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {isSignedIn ? userEmail : 'Not signed in'}
                    </div>
                    <div className="text-[11px] font-medium text-[#0B5FFF] mt-0.5">
                      Role: {role}
                      {role === 'Sales Executive' ? ` (${activeExecName})` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      onOpenSignInWindow();
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#0A2540] hover:bg-[#F4F8FF] flex items-center gap-2 cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5 text-[#0B5FFF]" />
                    {isSignedIn
                      ? emailVerified
                        ? 'Open Sign-In Window / Switch Account'
                        : 'Verify Email / Switch Account'
                      : 'Open Sign-In Window'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      onOpenSwitchRole();
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#0A2540] hover:bg-[#F4F8FF] flex items-center gap-2 cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5 text-[#0B5FFF]" />
                    Switch User / Role
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      onResetDemoData();
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#0A2540] hover:bg-[#F4F8FF] flex items-center gap-2 cursor-pointer md:hidden"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[#0B5FFF]" />
                    Reset demo data
                  </button>
                  {isSignedIn && (
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onSignOut();
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50 flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign out
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
