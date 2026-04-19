import { useState } from 'react';
import { Clock, LogIn, LogOut } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useFetch } from '../../hooks/useApi';
import { StatusBadge, Pagination, EmptyState, PageSpinner } from '../../components/common';
import { useAuth } from '../../context/AuthContext';

export default function AttendancePage() {
  const { canManage, isEmployee } = useAuth();
  const [page, setPage] = useState(1);
  const [filterDate, setFilterDate] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);

  const { data: statusData, refetch: refetchStatus } = useFetch('/attendance/status');
  const { data, pagination, loading, refetch } = useFetch(
    canManage ? '/attendance' : '/attendance/my',
    { page, limit: 15, status: filterStatus, start_date: filterDate, end_date: filterDate },
    [page, filterStatus, filterDate]
  );

  const todayStatus = statusData;
  const records = data || [];

  const handleCheckIn = async () => {
    setCheckingIn(true);
    try {
      await api.post('/attendance/checkin');
      toast.success('Checked in! Have a great day 🎉');
      refetchStatus(); refetch();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Check-in failed');
    } finally {
      setCheckingIn(false);
    }
  };

  const handleCheckOut = async () => {
    setCheckingOut(true);
    try {
      await api.post('/attendance/checkout');
      toast.success('Checked out! See you tomorrow 👋');
      refetchStatus(); refetch();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Check-out failed');
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="page-title">Attendance</h1>
        <p className="page-sub">Track daily check-ins and work hours</p>
      </div>

      {/* Today's check-in card */}
      <div className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500 font-medium">Today</p>
            <p className="text-2xl font-bold text-slate-900 mt-0.5">{format(new Date(), 'EEEE, MMMM d')}</p>
            {todayStatus?.record && (
              <div className="flex gap-4 mt-2">
                {todayStatus.record.check_in && (
                  <div>
                    <span className="text-xs text-slate-400">In: </span>
                    <span className="text-sm font-semibold text-emerald-600">
                      {format(new Date(todayStatus.record.check_in), 'hh:mm a')}
                    </span>
                  </div>
                )}
                {todayStatus.record.check_out && (
                  <div>
                    <span className="text-xs text-slate-400">Out: </span>
                    <span className="text-sm font-semibold text-slate-700">
                      {format(new Date(todayStatus.record.check_out), 'hh:mm a')}
                    </span>
                  </div>
                )}
                {todayStatus.record.total_hours && (
                  <div>
                    <span className="text-xs text-slate-400">Hours: </span>
                    <span className="text-sm font-semibold text-brand-600">{todayStatus.record.total_hours}h</span>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button
              onClick={handleCheckIn}
              disabled={checkingIn || todayStatus?.checked_in}
              className={`btn btn-lg gap-2 ${
                todayStatus?.checked_in
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'btn-primary shadow-lg shadow-brand-500/20'
              }`}
            >
              {checkingIn
                ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : <LogIn size={18} />}
              {todayStatus?.checked_in ? 'Checked In ✓' : 'Check In'}
            </button>
            <button
              onClick={handleCheckOut}
              disabled={checkingOut || !todayStatus?.checked_in || todayStatus?.checked_out}
              className={`btn btn-lg gap-2 ${
                (!todayStatus?.checked_in || todayStatus?.checked_out)
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'bg-slate-800 text-white hover:bg-slate-900 shadow-lg shadow-slate-800/20'
              }`}
            >
              {checkingOut
                ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : <LogOut size={18} />}
              {todayStatus?.checked_out ? 'Checked Out ✓' : 'Check Out'}
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2">
          <Clock size={15} className="text-slate-400" />
          <span className="text-sm text-slate-600 font-medium">Filter:</span>
        </div>
        <input
          type="date" value={filterDate}
          onChange={(e) => { setFilterDate(e.target.value); setPage(1); }}
          className="input w-auto"
        />
        <select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }} className="input w-auto">
          <option value="">All Status</option>
          <option value="present">Present</option>
          <option value="absent">Absent</option>
          <option value="half_day">Half Day</option>
          <option value="late">Late</option>
        </select>
        {(filterDate || filterStatus) && (
          <button onClick={() => { setFilterDate(''); setFilterStatus(''); setPage(1); }} className="btn btn-ghost btn-sm text-red-500">Clear</button>
        )}
      </div>

      {/* Table */}
      <div className="table-wrap">
        {loading ? <PageSpinner /> : records.length === 0 ? (
          <EmptyState title="No attendance records" description="Records will appear after employees check in" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="table-head">
                <tr>
                  {canManage && <th className="th">Employee</th>}
                  <th className="th">Date</th>
                  <th className="th">Check In</th>
                  <th className="th">Check Out</th>
                  <th className="th">Hours</th>
                  <th className="th">Status</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r._id} className="tr-hover">
                    {canManage && (
                      <td className="td">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-brand-100 text-brand-700 font-semibold text-xs flex items-center justify-center">
                            {r.employee_id?.name?.[0]}
                          </div>
                          <div>
                            <p className="font-medium text-slate-800 text-sm">{r.employee_id?.name}</p>
                            <p className="text-xs text-slate-400">{r.employee_id?.department}</p>
                          </div>
                        </div>
                      </td>
                    )}
                    <td className="td text-sm font-medium text-slate-700">{r.date}</td>
                    <td className="td text-sm text-emerald-600 font-medium">
                      {r.check_in ? format(new Date(r.check_in), 'hh:mm a') : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="td text-sm text-slate-600">
                      {r.check_out ? format(new Date(r.check_out), 'hh:mm a') : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="td">
                      {r.total_hours
                        ? <span className="font-mono text-sm font-semibold text-brand-600">{r.total_hours}h</span>
                        : <span className="text-slate-300 text-sm">—</span>}
                    </td>
                    <td className="td"><StatusBadge status={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>
    </div>
  );
}
