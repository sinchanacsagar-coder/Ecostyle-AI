import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Heart,
  Leaf,
  LogOut,
  Menu,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User as UserIcon,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Shop' },
  { to: '/categories', label: 'Categories' },
  { to: '/try-on', label: 'Virtual Try-On', icon: Sparkles },
  { to: '/sustainable', label: 'Sustainable Picks', icon: Leaf }
];

export function Navbar() {
  const { user, logout } = useAuth();
  const { cartSummary, wishlistIds } = useShop();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-cream-300/80 bg-cream-100/90 backdrop-blur-md">
      {/* Subtle sustainability & free shipping announcement strip */}
      <div className="bg-forest-800 px-4 py-1.5 text-center text-[11px] font-medium tracking-wide text-cream-100">
        Free shipping on orders above ₹1,499 · Transparent demo sustainability labels · Simulated sandbox payments only
      </div>

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-forest-700 text-cream-50 shadow-sm">
            <Leaf className="h-5 w-5" />
          </span>
          <span className="font-display text-xl font-bold tracking-tight text-forest-900">
            EcoStyle <span className="text-sage-500">AI</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-sage-100 text-forest-900'
                    : 'text-forest-800/80 hover:bg-cream-200 hover:text-forest-900'
                }`
              }
            >
              {Icon && <Icon className="h-3.5 w-3.5 text-forest-700" />}
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className="hidden items-center gap-1.5 rounded-full bg-sage-100 px-3 py-1.5 text-xs font-semibold text-forest-800 transition hover:bg-sage-200 sm:inline-flex"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin
            </Link>
          )}

          <Link
            to="/wishlist"
            aria-label="Wishlist"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-forest-800 transition hover:bg-cream-200"
          >
            <Heart className="h-5 w-5" />
            {wishlistIds.size > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-terracotta-500 px-1 text-[10px] font-bold text-white">
                {wishlistIds.size}
              </span>
            )}
          </Link>

          <Link
            to="/cart"
            aria-label="Shopping cart"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-forest-800 transition hover:bg-cream-200"
          >
            <ShoppingBag className="h-5 w-5" />
            {cartSummary.itemCount > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-forest-700 px-1 text-[10px] font-bold text-white">
                {cartSummary.itemCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="hidden items-center gap-1 sm:flex">
              <Link
                to="/profile"
                className="inline-flex items-center gap-2 rounded-full border border-cream-300 bg-white px-3.5 py-1.5 text-sm font-medium text-forest-900 transition hover:border-sage-400"
              >
                <UserIcon className="h-4 w-4 text-forest-700" />
                <span className="max-w-[90px] truncate">{user.name.split(' ')[0]}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Log out"
                aria-label="Log out"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-forest-700 transition hover:bg-cream-200"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="hidden rounded-full bg-forest-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-forest-800 sm:inline-flex"
            >
              Login
            </Link>
          )}

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-forest-800 hover:bg-cream-200 lg:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="border-t border-cream-300 bg-white px-4 py-4 shadow-soft lg:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium ${
                    isActive ? 'bg-sage-100 text-forest-900' : 'text-forest-800 hover:bg-cream-100'
                  }`
                }
              >
                {Icon && <Icon className="h-4 w-4 text-forest-700" />}
                {label}
              </NavLink>
            ))}

            <div className="my-2 border-t border-cream-200" />

            <Link
              to="/wishlist"
              onClick={() => setMenuOpen(false)}
              className="flex items-center justify-between rounded-xl px-4 py-2.5 text-sm font-medium text-forest-800 hover:bg-cream-100"
            >
              <span>Wishlist</span>
              <span className="rounded-full bg-sage-100 px-2 py-0.5 text-xs">{wishlistIds.size}</span>
            </Link>

            <Link
              to="/cart"
              onClick={() => setMenuOpen(false)}
              className="flex items-center justify-between rounded-xl px-4 py-2.5 text-sm font-medium text-forest-800 hover:bg-cream-100"
            >
              <span>Cart</span>
              <span className="rounded-full bg-forest-700 px-2 py-0.5 text-xs text-white">
                {cartSummary.itemCount}
              </span>
            </Link>

            {user?.role === 'admin' && (
              <Link
                to="/admin"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 rounded-xl bg-sage-50 px-4 py-2.5 text-sm font-semibold text-forest-800"
              >
                <ShieldCheck className="h-4 w-4" />
                Admin Dashboard
              </Link>
            )}

            {user ? (
              <>
                <Link
                  to="/profile"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-forest-800 hover:bg-cream-100"
                >
                  <UserIcon className="h-4 w-4" />
                  Profile ({user.name})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-left text-sm font-medium text-red-700 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" />
                  Log out
                </button>
              </>
            ) : (
              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="btn-primary mt-2 w-full"
              >
                Login / Create Account
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
