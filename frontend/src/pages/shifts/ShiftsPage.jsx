import { useState } from 'react';
import { Plus, Pencil, Trash2, Calendar, List } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday } from 'date-fns';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useFetch, useDebounce } from '../../hooks/useApi';
import { Modal, StatusBadge, Pagination, EmptyState, PageSpinner, FormField, ConfirmDialog } from '../../components/common';
import { useAuth } from '../../context/AuthContext';

const EMPTY_FORM = { employee_id: '', shift_date: '', start_time: '09:00', end_time: '17:00', branch: '', notes: '' };

export default function ShiftsPage() {
  const { canManage, user } = useAuth();
  const [page, setPage] = useState(1);
  const [view, setView] = useState('table');
  const [filterStatus, setFilterStatus] = useState('');

  const params = { page, limit: 12, status: filterStatus };

  const { data, pagination, loading, refetch } = useFetch('/shifts', params, [page, filterStatus]);
  const { data: employeesData } = useFetch('/employees', { limit: 100, status: 'active' });
  const { data: calendarData, refetch: refetchCal } = useFetch('/shifts/calendar', {
    start_date: startOfMonth(new Date()).toISOString(),
    end_date: endOfMonth(new Date()).toISOString(),
  });

  const [modal, setModal] = useState({ open: false, mode: 'create', shift: null });
  const [confirm, setConfirm] = useState({ open: false, id: null });
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  const openCreate = () => { setForm(EMPTY_FORM); setErrors({}); setModal({ open: true, mode: 'create', shift: null }); };
  const openEdit = (s) => {
    setForm({
      employee_id: s.employee_id?._id || s.employee_id,
      shift_date: format(new Date(s.shift_date), 'yyyy-MM-dd'),
      start_time: s.start_time, end_time: s.end_time,
      branch: s.branch, notes: s.notes || '',
    });
    setErrors({});
    setModal({ open: true, mode: 'edit', shift: s });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((err) => ({ ...err, [name]: '' }));
  };

  const validate = () => {
    const e = {};
    if (!form.employee_id) e.employee_id = 'Employee is required';
    if (!form.shift_date) e.shift_date = 'Date is required';
    if (!form.branch) e.branch = 'Branch is required';
    if (form.start_time >= form.end_time) e.end_time = 'End time must be after start time';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      if (modal.mode === 'create') {
        await api.post('/shifts', form);
        toast.success('Shift created');
      } else {
        await api.put(`/shifts/${modal.shift._id}`, form);
        toast.success('Shift updated');
      }
      setModal((m) => ({ ...m, open: false }));
      refetch(); refetchCal();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save shift');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async () => {
    try {
      await api.delete(`/shifts/${confirm.id}`);
      toast.success('Shift cancelled');
      setConfirm({ open: false, id: null });
      refetch(); refetchCal();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const shifts = data || [];
  const employees = employeesData || [];
  const calShifts = calendarData?.shifts || [];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="page-title">Shift Scheduling</h1>
          <p className="page-sub">Assign and manage employee shifts</p>
        </div>
        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl gap-1">
            <button onClick={() => setView('table')} className={`btn btn-sm !gap-1.5 ${view === 'table' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500 !bg-transparent'}`}>
              <List size={14} /> Table
            </button>
            <button onClick={() => setView('calendar')} className={`btn btn-sm !gap-1.5 ${view === 'calendar' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500 !bg-transparent'}`}>
              <Calendar size={14} /> Calendar
            </button>
          </div>
          {canManage && (
            <button onClick={openCreate} className="btn btn-primary"><Plus size={16} /> Add Shift</button>
          )}
        </div>
      </div>

      {/* Filters (table view only) */}
      {view === 'table' && (
        <div className="card p-4 flex gap-3 flex-wrap">
          <select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }} className="input w-auto">
            <option value="">All Status</option>
            <option value="scheduled">Scheduled</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="missed">Missed</option>
          </select>
        </div>
      )}

      {/* Table view */}
      {view === 'table' && (
        <div className="table-wrap">
          {loading ? <PageSpinner /> : shifts.length === 0 ? (
            <EmptyState title="No shifts found" description="No shifts match your filters"
              action={canManage && <button onClick={openCreate} className="btn btn-primary btn-sm"><Plus size={14}/>Add Shift</button>} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="table-head">
                  <tr>
                    {['Employee','Date','Time','Branch','Status',''].map((h) => <th key={h} className="th">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {shifts.map((s) => (
                    <tr key={s._id} className="tr-hover">
                      <td className="td">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-brand-100 text-brand-700 font-semibold text-xs flex items-center justify-center flex-shrink-0">
                            {s.employee_id?.name?.[0]}
                          </div>
                          <div>
                            <p className="font-medium text-slate-800 text-sm">{s.employee_id?.name}</p>
                            <p className="text-xs text-slate-400">{s.employee_id?.department}</p>
                          </div>
                        </div>
                      </td>
                      <td className="td">
                        <p className="font-medium text-slate-700 text-sm">{format(new Date(s.shift_date), 'EEE, MMM d')}</p>
                        <p className="text-xs text-slate-400">{format(new Date(s.shift_date), 'yyyy')}</p>
                      </td>
                      <td className="td font-mono text-sm text-slate-700">{s.start_time} – {s.end_time}</td>
                      <td className="td text-slate-600 text-sm">{s.branch}</td>
                      <td className="td"><StatusBadge status={s.status} /></td>
                      <td className="td">
                        {canManage && s.status === 'scheduled' && (
                          <div className="flex items-center gap-1">
                            <button onClick={() => openEdit(s)} className="btn btn-ghost btn-sm !px-2"><Pencil size={14}/></button>
                            <button onClick={() => setConfirm({ open: true, id: s._id })} className="btn btn-ghost btn-sm !px-2 text-red-400 hover:bg-red-50"><Trash2 size={14}/></button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}

      {/* Calendar view */}
      {view === 'calendar' && (
        <ShiftCalendar shifts={calShifts} />
      )}

      {/* Modal */}
      <Modal isOpen={modal.open} onClose={() => setModal((m) => ({ ...m, open: false }))}
        title={modal.mode === 'create' ? 'Schedule Shift' : 'Edit Shift'}>
        <div className="space-y-4">
          <FormField label="Employee" error={errors.employee_id} required>
            <select name="employee_id" value={form.employee_id} onChange={handleChange} className={`input ${errors.employee_id ? 'input-error' : ''}`}>
              <option value="">Select employee…</option>
              {employees.map((e) => <option key={e._id} value={e._id}>{e.name} – {e.department}</option>)}
            </select>
          </FormField>
          <FormField label="Shift Date" error={errors.shift_date} required>
            <input type="date" name="shift_date" value={form.shift_date} onChange={handleChange} className={`input ${errors.shift_date ? 'input-error' : ''}`} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Start Time" required>
              <input type="time" name="start_time" value={form.start_time} onChange={handleChange} className="input" />
            </FormField>
            <FormField label="End Time" error={errors.end_time} required>
              <input type="time" name="end_time" value={form.end_time} onChange={handleChange} className={`input ${errors.end_time ? 'input-error' : ''}`} />
            </FormField>
          </div>
          <FormField label="Branch" error={errors.branch} required>
            <input name="branch" value={form.branch} onChange={handleChange} className={`input ${errors.branch ? 'input-error' : ''}`} placeholder="HQ" />
          </FormField>
          <FormField label="Notes">
            <textarea name="notes" value={form.notes} onChange={handleChange} rows={2} className="input resize-none" placeholder="Optional notes…" />
          </FormField>
        </div>
        <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-slate-100">
          <button onClick={() => setModal((m) => ({ ...m, open: false }))} className="btn btn-secondary">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn btn-primary">
            {saving ? <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Saving…</> : modal.mode === 'create' ? 'Schedule' : 'Save'}
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={confirm.open}
        onClose={() => setConfirm({ open: false, id: null })}
        onConfirm={handleCancel}
        title="Cancel Shift"
        message="Are you sure you want to cancel this shift? This action cannot be undone."
        confirmLabel="Cancel Shift"
        danger
      />
    </div>
  );
}

function ShiftCalendar({ shifts }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const days = eachDayOfInterval({ start: startOfMonth(currentMonth), end: endOfMonth(currentMonth) });
  const startDay = startOfMonth(currentMonth).getDay();

  const getShiftsForDay = (day) => shifts.filter((s) => isSameDay(new Date(s.shift_date), day));

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-5">
        <button onClick={() => setCurrentMonth((d) => { const n = new Date(d); n.setMonth(d.getMonth()-1); return n; })} className="btn btn-secondary btn-sm">‹ Prev</button>
        <h3 className="font-semibold text-slate-900">{format(currentMonth, 'MMMM yyyy')}</h3>
        <button onClick={() => setCurrentMonth((d) => { const n = new Date(d); n.setMonth(d.getMonth()+1); return n; })} className="btn btn-secondary btn-sm">Next ›</button>
      </div>

      <div className="grid grid-cols-7 gap-px bg-slate-100 rounded-xl overflow-hidden border border-slate-100">
        {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((d) => (
          <div key={d} className="bg-slate-50 text-center text-xs font-semibold text-slate-400 py-2">{d}</div>
        ))}
        {Array.from({ length: startDay }, (_, i) => (
          <div key={`e${i}`} className="bg-white min-h-[80px]" />
        ))}
        {days.map((day) => {
          const dayShifts = getShiftsForDay(day);
          return (
            <div key={day.toISOString()}
              className={`bg-white min-h-[80px] p-1.5 border-t border-slate-50 ${isToday(day) ? 'bg-brand-50' : ''}`}>
              <p className={`text-xs font-semibold mb-1 w-6 h-6 flex items-center justify-center rounded-full
                ${isToday(day) ? 'bg-brand-600 text-white' : 'text-slate-500'}`}>
                {format(day, 'd')}
              </p>
              <div className="space-y-0.5">
                {dayShifts.slice(0, 3).map((s) => (
                  <div key={s._id}
                    className="text-[10px] leading-tight px-1.5 py-0.5 rounded bg-brand-100 text-brand-700 truncate">
                    {s.employee_id?.name?.split(' ')[0]} {s.start_time}
                  </div>
                ))}
                {dayShifts.length > 3 && (
                  <div className="text-[10px] text-slate-400 pl-1">+{dayShifts.length - 3} more</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
