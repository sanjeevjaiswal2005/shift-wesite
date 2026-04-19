import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Users, CalendarDays, ClipboardCheck,
  FileText, X, Zap, LogOut, User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const NAV = [
  { to: '/dashboard',  label: 'Dashboard',  icon: LayoutDashboard, roles: ['admin','manager','employee'] },
  { to: '/employees',  label: 'Employees',  icon: Users,           roles: ['admin','manager'] },
  { to: '/shifts',     label: 'Shifts',     icon: CalendarDays,    roles: ['admin','manager','employee'] },
  { to: '/attendance', label: 'Attendance', icon: ClipboardCheck,  roles: ['admin','manager','employee'] },
  { to: '/leaves',     label: 'Leaves',     icon: FileText,        roles: ['admin','manager','employee'] },
];

const ROLE_COLORS = {
  admin:    'bg-violet-100 text-violet-700',
  manager:  'bg-sky-100 text-sky-700',
  employee: 'bg-emerald-100 text-emerald-700',
};

export default function Sidebar({ onClose }) {
  const { user, logout } = useAuth();
  const links = NAV.filter(n => n.roles.includes(user?.role));

  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-100 flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center shadow-sm">
            <Zap size={16} className="text-white" />
          </div>
          <span className="font-bold text-slate-900 text-lg tracking-tight">ShiftPro</span>
        </div>
        <button onClick={onClose} className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
          <X size={18} />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto scrollbar-thin">
        <p className="px-3 mb-2 text-[10px] font-semibold text-slate-400 uppercase tracking-widest">Menu</p>
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onClose}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`
            }
          >
            <Icon size={17} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* User footer */}
      <div className="border-t border-slate-100 p-3 flex-shrink-0">
        <NavLink
          to="/profile"
          onClick={onClose}
          className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''} mb-1`}
        >
          <User size={17} />
          Profile
        </NavLink>
        <button
          onClick={logout}
          className="sidebar-link w-full text-red-500 hover:bg-red-50 hover:text-red-600"
        >
          <LogOut size={17} />
          Logout
        </button>

        <div className="mt-3 mx-1 p-3 rounded-xl bg-slate-50 border border-slate-100">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-semibold text-sm flex-shrink-0">
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-800 truncate">{user?.name}</p>
              <span className={`badge text-[10px] mt-0.5 ${ROLE_COLORS[user?.role]}`}>
                {user?.role}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
