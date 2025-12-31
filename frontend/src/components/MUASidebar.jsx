import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { NotificationBell } from './NotificationBell';
import { 
  LayoutDashboard, 
  Package, 
  Calendar,
  User,
  FileText,
  LogOut,
  ChevronRight
} from 'lucide-react';

export const MUASidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const menuItems = [
    { path: '/mua', icon: LayoutDashboard, label: 'Dashboard', exact: true },
    { path: '/mua/packages', icon: Package, label: 'Kelola Paket' },
    { path: '/mua/bookings', icon: Calendar, label: 'Pesanan Masuk' },
    { path: '/mua/profile', icon: User, label: 'Profil Bisnis' },
    { path: '/mua/reports', icon: FileText, label: 'Laporan' },
  ];

  const isActive = (path, exact) => {
    if (exact) {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="w-72 bg-white border-r border-stone-200 min-h-screen flex flex-col">
      {/* Logo & User Info */}
      <div className="p-6 border-b border-stone-200">
        <Link to="/mua" className="flex items-center space-x-3 mb-6">
          <img 
            src="https://customer-assets.emergentagent.com/job_wedvendo/artifacts/frktgf8i_WPMSlogo.png" 
            alt="Logo" 
            className="h-10 w-auto"
          />
          <span className="font-serif text-lg font-semibold text-violet-900">MUA Panel</span>
        </Link>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-full bg-violet-100 flex items-center justify-center">
              <span className="text-violet-900 font-semibold text-lg">
                {user?.full_name?.charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <p className="font-semibold text-violet-900 text-sm">{user?.full_name}</p>
              <p className="text-xs text-slate-500">MUA/Vendor</p>
            </div>
          </div>
          <NotificationBell />
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 p-4 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path, item.exact);
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 group ${
                active
                  ? 'bg-violet-50 text-violet-900'
                  : 'text-slate-600 hover:bg-stone-50 hover:text-violet-900'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Icon className={`w-5 h-5 ${active ? 'text-violet-600' : 'text-slate-400 group-hover:text-violet-600'}`} />
                <span className="font-medium text-sm">{item.label}</span>
              </div>
              {active && <ChevronRight className="w-4 h-4 text-violet-600" />}
            </Link>
          );
        })}
      </nav>

      {/* Logout Button */}
      <div className="p-4 border-t border-stone-200">
        <button
          onClick={handleLogout}
          className="flex items-center space-x-3 px-4 py-3 rounded-xl w-full text-red-600 hover:bg-red-50 transition-all duration-200"
        >
          <LogOut className="w-5 h-5" />
          <span className="font-medium text-sm">Keluar</span>
        </button>
      </div>
    </div>
  );
};
