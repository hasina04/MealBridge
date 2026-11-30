import {
  BarChart3,
  Bell,
  ClipboardList,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PackagePlus,
  Search,
  Settings,
  ShieldCheck,
  Truck,
  UserCheck,
  UserCircle,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import { VerificationBanner } from '../common/VerificationBanner';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

export function DashboardShell({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const { unreadCount } = useRealtime();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!user) return null;

  const roleNavs: Record<string, NavItem[]> = {
    donor: [
      { label: 'Overview', to: '/donor', icon: LayoutDashboard, end: true },
      { label: 'Create Donation', to: '/donor/create', icon: PackagePlus },
      { label: 'My Donations', to: '/donor/donations', icon: UtensilsCrossed },
      { label: 'Incoming Requests', to: '/donor/requests', icon: ClipboardList },
      { label: 'Donation History', to: '/donor/history', icon: History },
    ],
    ngo: [
      { label: 'Overview', to: '/ngo', icon: LayoutDashboard, end: true },
      { label: 'Browse Food', to: '/ngo/browse', icon: Search },
      { label: 'My Requests', to: '/ngo/requests', icon: ClipboardList },
      { label: 'Delivery Tracking', to: '/ngo/tracking', icon: Truck },
      { label: 'Request History', to: '/ngo/history', icon: History },
    ],
    volunteer: [
      { label: 'Overview', to: '/volunteer', icon: LayoutDashboard, end: true },
      { label: 'Available Tasks', to: '/volunteer/available', icon: Search },
      { label: 'Assigned Deliveries', to: '/volunteer/assigned', icon: Truck },
      { label: 'Delivery History', to: '/volunteer/history', icon: History },
    ],
    admin: [
      { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
      { label: 'User Management', to: '/admin/users', icon: Users },
      { label: 'Verifications', to: '/admin/verifications', icon: UserCheck },
      { label: 'Donations', to: '/admin/donations', icon: UtensilsCrossed },
      { label: 'Requests', to: '/admin/requests', icon: ClipboardList },
      { label: 'Deliveries', to: '/admin/deliveries', icon: Truck },
      { label: 'Feedback & Reports', to: '/admin/feedback', icon: MessageSquare },
      { label: 'Impact Analytics', to: '/admin/analytics', icon: BarChart3 },
      { label: 'Platform Settings', to: '/admin/settings', icon: Settings },
    ],
  };

  const navItems = roleNavs[user.role] || [];

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#173D30] text-[#F5EEDB]">
      <div className="px-6 h-16 flex items-center justify-between border-b border-[#F5EEDB]/10">
        <Link to="/" className="font-serif text-xl font-bold tracking-tight text-[#F5EEDB]">
          MEALBRIDGE
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 text-[#F5EEDB]/80 hover:text-[#F5EEDB]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-6 py-4 border-b border-[#F5EEDB]/10">
        <p className="text-xs font-medium text-[#D9F078] capitalize">{user.role} Workspace</p>
        <p className="text-sm font-semibold text-[#F5EEDB] truncate mt-0.5">
          {user.organizationName || user.name}
        </p>
        <p className="text-xs text-[#F5EEDB]/65 truncate">{user.email}</p>
      </div>

      <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#D9F078] text-[#173D30] font-semibold'
                    : 'text-[#F5EEDB]/85 hover:bg-[#F5EEDB]/10 hover:text-[#F5EEDB]'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}

        <div className="pt-4 mt-4 border-t border-[#F5EEDB]/10 space-y-1">
          <NavLink
            to="/notifications"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#D9F078] text-[#173D30] font-semibold'
                  : 'text-[#F5EEDB]/85 hover:bg-[#F5EEDB]/10'
              }`
            }
          >
            <span className="flex items-center gap-3">
              <Bell className="w-4 h-4 shrink-0" />
              <span>Notifications</span>
            </span>
            {unreadCount > 0 && (
              <span className="font-mono text-xs font-semibold tabular-nums px-1.5 py-0.5 rounded bg-[#E98A51] text-[#252820]">
                {unreadCount}
              </span>
            )}
          </NavLink>

          <NavLink
            to="/profile"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#D9F078] text-[#173D30] font-semibold'
                  : 'text-[#F5EEDB]/85 hover:bg-[#F5EEDB]/10'
              }`
            }
          >
            <UserCircle className="w-4 h-4 shrink-0" />
            <span>Profile &amp; Verification</span>
          </NavLink>
        </div>
      </nav>

      <div className="p-4 border-t border-[#F5EEDB]/10">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-[#F5EEDB]/80 hover:bg-[#F5EEDB]/10 hover:text-[#F5EEDB] transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F5EEDB] text-[#252820]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] h-full shadow-2xl">{sidebarContent}</div>
          <div
            className="flex-1 bg-[#252820]/50"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-[#F5EEDB]/95 backdrop-blur-sm border-b border-[#252820]/10 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation drawer"
              className="lg:hidden p-2 rounded-lg text-[#252820] hover:bg-[#252820]/5 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#252820]/60">
                <ShieldCheck className="w-3.5 h-3.5 text-[#173D30] shrink-0" />
                <span className="capitalize truncate">{user.role} Portal</span>
                {subtitle && (
                  <>
                    <span aria-hidden="true">/</span>
                    <span className="truncate">{subtitle}</span>
                  </>
                )}
              </div>
              <h1 className="font-serif text-lg sm:text-xl font-semibold text-[#173D30] truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/notifications"
              aria-label="Notifications"
              className="relative p-2 rounded-lg border border-[#252820]/15 bg-[#FAF6EA] text-[#252820] hover:bg-[#252820]/5"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 text-[10px] font-mono font-bold rounded bg-[#E98A51] text-[#252820] tabular-nums">
                  {unreadCount}
                </span>
              )}
            </Link>
            {action}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto">
          <VerificationBanner user={user} />
          {children}
        </main>
      </div>
    </div>
  );
}
