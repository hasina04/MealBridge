import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function getDashboardHomePath(role?: string) {
  if (role === 'donor') return '/donor';
  if (role === 'ngo') return '/ngo';
  if (role === 'volunteer') return '/volunteer';
  if (role === 'admin') return '/admin';
  return '/login';
}

export function PublicNavbar() {
  const { user, needsProfileSetup } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    { label: 'About', to: '/about' },
    { label: 'How It Works', to: '/how-it-works' },
    { label: 'Impact', to: '/#impact' },
    { label: 'Community', to: '/#community' },
    { label: 'Contact', to: '/contact' },
  ];

  const handleNavClick = (to: string) => {
    setMobileOpen(false);
    if (to.startsWith('/#') && location.pathname === '/') {
      const id = to.slice(2);
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F5EEDB]/95 backdrop-blur-sm border-b border-[#252820]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <Link
          to="/"
          className="font-serif text-xl font-bold tracking-tight text-[#173D30] whitespace-nowrap shrink-0"
        >
          MEALBRIDGE
        </Link>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#252820]/80"
        >
          {navLinks.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              onClick={() => handleNavClick(item.to)}
              className="hover:text-[#173D30] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Zone 3: 1 primary action + mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to={
              user
                ? getDashboardHomePath(user.role)
                : needsProfileSetup
                  ? '/complete-profile'
                  : '/login'
            }
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB] hover:bg-[#173D30]/90 transition-colors whitespace-nowrap shrink-0"
          >
            {user ? 'Open Workspace' : needsProfileSetup ? 'Complete Profile' : 'Sign In'}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 rounded-lg text-[#252820] hover:bg-[#252820]/5"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#252820]/10 bg-[#FAF6EA] px-4 py-4 space-y-2">
          {navLinks.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              onClick={() => handleNavClick(item.to)}
              className="block px-3 py-2.5 text-sm font-medium text-[#252820] rounded-lg hover:bg-[#173D30]/5"
            >
              {item.label}
            </Link>
          ))}
          {!user && (
            <Link
              to="/register"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 text-sm font-semibold text-[#173D30] rounded-lg hover:bg-[#173D30]/5"
            >
              Create Account
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
