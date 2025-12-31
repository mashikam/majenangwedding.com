import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from './ui/button';
import { LogOut, User, LayoutDashboard } from 'lucide-react';
import { NotificationBell } from './NotificationBell';

export const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getDashboardLink = () => {
    if (!user) return '/';
    if (user.role === 'admin') return '/admin';
    if (user.role === 'mua') return '/mua';
    return '/customer';
  };

  return (
    <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-pink-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="flex items-center justify-between h-20">
          <Link to="/" className="flex items-center space-x-3">
            <img 
              src="https://customer-assets.emergentagent.com/job_wedvendo/artifacts/frktgf8i_WPMSlogo.png" 
              alt="Majenang Wedding Planner" 
              className="h-12 w-auto object-contain"
            />
            <span className="font-serif text-xl font-semibold text-violet-900">Majenang Wedding Planner</span>
          </Link>

          <div className="hidden md:flex items-center space-x-8">
            <Link to="/packages" className="text-slate-600 hover:text-violet-800 transition-colors font-medium text-sm uppercase tracking-wide">
              Paket Wedding
            </Link>
            {isAuthenticated && user?.role === 'mua' && (
              <Link to="/mua" className="text-slate-600 hover:text-violet-800 transition-colors font-medium text-sm uppercase tracking-wide">
                Dashboard MUA
              </Link>
            )}
            {isAuthenticated && user?.role === 'admin' && (
              <Link to="/admin" className="text-slate-600 hover:text-violet-800 transition-colors font-medium text-sm uppercase tracking-wide">
                Admin
              </Link>
            )}
          </div>

          <div className="flex items-center space-x-4">
            {isAuthenticated ? (
              <>
                <NotificationBell />
                <Button
                  data-testid="dashboard-button"
                  variant="ghost"
                  onClick={() => navigate(getDashboardLink())}
                  className="rounded-full hover:bg-pink-50"
                >
                  <LayoutDashboard className="w-5 h-5 mr-2" />
                  Dashboard
                </Button>
                <Button
                  data-testid="logout-button"
                  variant="ghost"
                  onClick={handleLogout}
                  className="rounded-full hover:bg-pink-50"
                >
                  <LogOut className="w-5 h-5 mr-2" />
                  Keluar
                </Button>
              </>
            ) : (
              <>
                <Button
                  data-testid="login-button"
                  variant="ghost"
                  onClick={() => navigate('/login')}
                  className="rounded-full hover:bg-pink-50"
                >
                  <User className="w-5 h-5 mr-2" />
                  Masuk
                </Button>
                <Button
                  data-testid="register-button"
                  onClick={() => navigate('/register')}
                  className="rounded-full px-8 py-6 bg-gradient-to-r from-violet-400 to-fuchsia-400 hover:from-violet-500 hover:to-fuchsia-500 text-white shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
                >
                  Daftar
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};
