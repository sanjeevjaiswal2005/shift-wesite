import { useEffect, useState } from 'react';
import { Users, CalendarDays, ClipboardCheck, FileText, TrendingUp } from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { format } from 'date-fns';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { StatCard, StatusBadge, PageSpinner } from '../../components/common';

const DEPT_COLORS = ['#6366f1','#22c55e','#f59e0b','#06b6d4','#ec4899','#8b5cf6','#10b981','#f97316'];

export default function DashboardPage() {
  const { user, canManage } = useAuth();
  const [stats, setStats] = useState(null);
  const [myStats, setMyStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        if (canManage) {
          const [s, m] = await Promise.all([
            api.get('/dashboard/stats'),
            api.get('/dashboard/my-stats'),
          ]);
          setStats(s.data.data);
          setMyStats(m.data.data);
        } else {
          const m = await api.get('/dashboard/my-stats');
          setMyStats(m.data.data);
        }
      } catch {}
      setLoading(false);
    };
    load();
  }, [canManage]);

  if (loading) return <PageSpinner />;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="page-title">Good {getGreeting()}, {user?.name?.split(' ')[0]} 👋</h1>
        <p className="page-sub">{format(new Date(), 'EEEE, MMMM d, yyyy')} — Here's what's happening today</p>
      </div>

      {/* Admin/Manager stats */}
      {canManage && stats && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Total Employees"  value={stats.stats.totalEmployees}  icon={Users}           color="brand" />
            <StatCard title="Present Today"    value={stats.stats.todayPresent}    icon={ClipboardCheck}  color="green" />
            <StatCard title="Today's Shifts"   value={stats.stats.todayShifts}     icon={CalendarDays}    color="sky"   />
            <StatCard title="Pending Leaves"   value={stats.stats.pendingLeaves}   icon={FileText}        color="amber" />
          </div>

          {/* Charts row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Attendance trend */}
            <div className="card p-5 lg:col-span-2">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-slate-900">Attendance Trend</h3>
                  <p className="text-xs text-slate-400">Last 7 days</p>
                </div>
                <div className="w-8 h-8 rounded-lg bg-brand-50 flex items-center justify-center">
                  <TrendingUp size={16} className="text-brand-600" />
                </div>
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={stats.attendanceTrend} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="attendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="_id" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                  <Area type="monotone" dataKey="present" stroke="#6366f1" strokeWidth={2} fill="url(#attendGrad)" name="Present" />
                  <Area type="monotone" dataKey="total" stroke="#e2e8f0" strokeWidth={1} fill="none" name="Total" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Department breakdown */}
            <div className="card p-5">
              <h3 className="font-semibold text-slate-900 mb-1">By Department</h3>
              <p className="text-xs text-slate-400 mb-4">Active employees</p>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={stats.departmentBreakdown.filter(d => d._id)}
                    dataKey="count"
                    nameKey="_id"
                    cx="50%" cy="50%"
                    innerRadius={50} outerRadius={80}
                    paddingAngle={3}
                  >
                    {stats.departmentBreakdown.map((_, i) => (
                      <Cell key={i} fill={DEPT_COLORS[i % DEPT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Two columns: Upcoming Shifts + Pending Leaves */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <UpcomingShiftsPanel shifts={stats.upcomingShifts} />
            <PendingLeavesPanel leaves={stats.recentLeaves} />
          </div>
        </>
      )}

      {/* Employee personal stats */}
      {myStats && (
        <EmployeeStatsSection myStats={myStats} />
      )}
    </div>
  );
}

function EmployeeStatsSection({ myStats }) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-slate-800">My Overview</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <StatCard title="Days Present (Month)" value={myStats.monthlyAttendance} icon={ClipboardCheck} color="green" />
        <StatCard title="Pending Leaves"       value={myStats.pendingLeaves}      icon={FileText}       color="amber" />
        <StatCard title="Upcoming Shifts"      value={myStats.upcomingShifts?.length ?? 0} icon={CalendarDays} color="sky" />
      </div>

      {/* Today's status */}
      {myStats.todayRecord && (
        <div className="card p-5">
          <h3 className="font-semibold text-slate-900 mb-3">Today's Attendance</h3>
          <div className="flex items-center gap-6 flex-wrap">
            <div>
              <p className="text-xs text-slate-400">Check-in</p>
              <p className="text-sm font-semibold text-slate-800">
                {myStats.todayRecord.check_in ? format(new Date(myStats.todayRecord.check_in), 'hh:mm a') : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Check-out</p>
              <p className="text-sm font-semibold text-slate-800">
                {myStats.todayRecord.check_out ? format(new Date(myStats.todayRecord.check_out), 'hh:mm a') : 'Not yet'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Hours worked</p>
              <p className="text-sm font-semibold text-slate-800">
                {myStats.todayRecord.total_hours ? `${myStats.todayRecord.total_hours}h` : '—'}
              </p>
            </div>
            <StatusBadge status={myStats.todayRecord.status} />
          </div>
        </div>
      )}

      {/* Upcoming shifts */}
      {myStats.upcomingShifts?.length > 0 && (
        <div className="card p-5">
          <h3 className="font-semibold text-slate-900 mb-3">Upcoming Shifts</h3>
          <div className="space-y-2">
            {myStats.upcomingShifts.map((s) => (
              <div key={s._id} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
                <div>
                  <p className="text-sm font-medium text-slate-700">
                    {format(new Date(s.shift_date), 'EEE, MMM d')}
                  </p>
                  <p className="text-xs text-slate-400">{s.branch}</p>
                </div>
                <span className="text-sm font-mono text-slate-600">{s.start_time} – {s.end_time}</span>
                <StatusBadge status={s.status} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function UpcomingShiftsPanel({ shifts }) {
  return (
    <div className="card p-5">
      <h3 className="font-semibold text-slate-900 mb-4">Upcoming Shifts <span className="text-xs text-slate-400 font-normal ml-1">next 7 days</span></h3>
      {shifts?.length === 0 ? (
        <p className="text-slate-400 text-sm text-center py-8">No upcoming shifts</p>
      ) : (
        <div className="space-y-2">
          {shifts?.slice(0, 6).map((s) => (
            <div key={s._id} className="flex items-center gap-3 py-2 border-b border-slate-50 last:border-0">
              <div className="w-9 h-9 rounded-lg bg-brand-50 text-brand-600 flex flex-col items-center justify-center flex-shrink-0 text-center leading-none">
                <span className="text-[9px] uppercase font-bold">{format(new Date(s.shift_date), 'MMM')}</span>
                <span className="text-base font-bold">{format(new Date(s.shift_date), 'd')}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-700 truncate">{s.employee_id?.name}</p>
                <p className="text-xs text-slate-400">{s.start_time}–{s.end_time} · {s.branch}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PendingLeavesPanel({ leaves }) {
  return (
    <div className="card p-5">
      <h3 className="font-semibold text-slate-900 mb-4">Pending Leave Requests</h3>
      {leaves?.length === 0 ? (
        <p className="text-slate-400 text-sm text-center py-8">No pending requests</p>
      ) : (
        <div className="space-y-2">
          {leaves?.map((l) => (
            <div key={l._id} className="flex items-center gap-3 py-2 border-b border-slate-50 last:border-0">
              <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center font-semibold text-sm flex-shrink-0">
                {l.employee_id?.name?.[0]}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-700 truncate">{l.employee_id?.name}</p>
                <p className="text-xs text-slate-400 capitalize">{l.leave_type} · {l.total_days} day{l.total_days !== 1 ? 's' : ''}</p>
              </div>
              <StatusBadge status={l.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}
