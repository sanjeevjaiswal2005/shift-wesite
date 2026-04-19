import { useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, Filter } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useFetch, useDebounce } from '../../hooks/useApi';
import { Modal, StatusBadge, Pagination, EmptyState, SearchInput, ConfirmDialog, PageSpinner, FormField } from '../../components/common';
import { useAuth } from '../../context/AuthContext';

const EMPTY_FORM = { name:'', email:'', password:'', role:'employee', department:'', branch:'', designation:'', status:'active', manager_id:'' };

export default function EmployeesPage() {
  const { isAdmin } = useAuth();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const debouncedSearch = useDebounce(search, 400);

  const { data, pagination, loading, refetch } = useFetch('/employees', {
    page, limit: 10,
    search: debouncedSearch,
    status: filterStatus,
    department: filterDept,
  }, [page, debouncedSearch, filterStatus, filterDept]);

  const { data: managersData } = useFetch('/employees/managers');

  const [modal, setModal] = useState({ open: false, mode: 'create', employee: null });
  const [confirm, setConfirm] = useState({ open: false, id: null });
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  const openCreate = () => { setForm(EMPTY_FORM); setErrors({}); setModal({ open: true, mode: 'create', employee: null }); };
  const openEdit = (emp) => {
    setForm({ name: emp.name, email: emp.email, password: '', role: emp.role,
      department: emp.department || '', branch: emp.branch || '',
      designation: emp.designation || '', status: emp.status,
      manager_id: emp.manager_id?._id || emp.manager_id || '' });
    setErrors({});
    setModal({ open: true, mode: 'edit', employee: emp });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((err) => ({ ...err, [name]: '' }));
  };

  const validate = () => {
    const e = {};
    if (!form.name) e.name = 'Name is required';
    if (!form.email) e.email = 'Email is required';
    if (modal.mode === 'create' && !form.password) e.password = 'Password is required';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = { ...form };
      if (!payload.password) delete payload.password;
      if (!payload.manager_id) delete payload.manager_id;

      if (modal.mode === 'create') {
        await api.post('/employees', payload);
        toast.success('Employee created');
      } else {
        await api.put(`/employees/${modal.employee._id}`, payload);
        toast.success('Employee updated');
      }
      setModal((m) => ({ ...m, open: false }));
      refetch();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/employees/${confirm.id}`);
      toast.success('Employee deactivated');
      setConfirm({ open: false, id: null });
      refetch();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const employees = data || [];
  const managers = managersData?.managers || [];

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="page-title">Employees</h1>
          <p className="page-sub">Manage your team members</p>
        </div>
        <button onClick={openCreate} className="btn btn-primary">
          <Plus size={16} /> Add Employee
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3 items-center">
        <SearchInput value={search} onChange={setSearch} placeholder="Search name, email…" />
        <select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}
          className="input w-auto">
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="on_leave">On Leave</option>
        </select>
        <input value={filterDept} onChange={(e) => { setFilterDept(e.target.value); setPage(1); }}
          placeholder="Department…" className="input w-40" />
        {(filterStatus || filterDept || search) && (
          <button onClick={() => { setFilterStatus(''); setFilterDept(''); setSearch(''); setPage(1); }}
            className="btn btn-ghost btn-sm text-red-500">Clear filters</button>
        )}
      </div>

      {/* Table */}
      <div className="table-wrap">
        {loading ? <PageSpinner /> : employees.length === 0 ? (
          <EmptyState title="No employees found" description="Try adjusting your filters or add a new employee"
            action={<button onClick={openCreate} className="btn btn-primary btn-sm"><Plus size={14}/>Add Employee</button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="table-head">
                <tr>
                  {['Employee','Department','Branch','Designation','Status','Joined',''].map((h) => (
                    <th key={h} className="th">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {employees.map((emp) => (
                  <tr key={emp._id} className="tr-hover">
                    <td className="td">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 font-semibold text-sm flex items-center justify-center flex-shrink-0">
                          {emp.name?.[0]?.toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-slate-800 leading-tight">{emp.name}</p>
                          <p className="text-xs text-slate-400 leading-tight">{emp.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="td text-slate-600">{emp.department || '—'}</td>
                    <td className="td text-slate-600">{emp.branch || '—'}</td>
                    <td className="td text-slate-600">{emp.designation || '—'}</td>
                    <td className="td"><StatusBadge status={emp.status} /></td>
                    <td className="td text-slate-500 text-xs">{emp.joining_date ? format(new Date(emp.joining_date), 'MMM d, yyyy') : '—'}</td>
                    <td className="td">
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEdit(emp)} className="btn btn-ghost btn-sm !px-2"><Pencil size={14}/></button>
                        {isAdmin && (
                          <button onClick={() => setConfirm({ open: true, id: emp._id })} className="btn btn-ghost btn-sm !px-2 text-red-400 hover:bg-red-50"><Trash2 size={14}/></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>

      {/* Create/Edit Modal */}
      <Modal isOpen={modal.open} onClose={() => setModal((m) => ({ ...m, open: false }))}
        title={modal.mode === 'create' ? 'Add Employee' : 'Edit Employee'} maxWidth="max-w-2xl">
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Full Name" error={errors.name} required>
            <input name="name" value={form.name} onChange={handleChange} className={`input ${errors.name ? 'input-error' : ''}`} placeholder="Jane Doe" />
          </FormField>
          <FormField label="Email" error={errors.email} required>
            <input name="email" type="email" value={form.email} onChange={handleChange} className={`input ${errors.email ? 'input-error' : ''}`} placeholder="jane@company.com" />
          </FormField>
          {modal.mode === 'create' && (
            <FormField label="Password" error={errors.password} required>
              <input name="password" type="password" value={form.password} onChange={handleChange} className={`input ${errors.password ? 'input-error' : ''}`} placeholder="••••••••" />
            </FormField>
          )}
          <FormField label="Role">
            <select name="role" value={form.role} onChange={handleChange} className="input">
              <option value="employee">Employee</option>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </select>
          </FormField>
          <FormField label="Department">
            <input name="department" value={form.department} onChange={handleChange} className="input" placeholder="Engineering" />
          </FormField>
          <FormField label="Branch">
            <input name="branch" value={form.branch} onChange={handleChange} className="input" placeholder="HQ" />
          </FormField>
          <FormField label="Designation">
            <input name="designation" value={form.designation} onChange={handleChange} className="input" placeholder="Developer" />
          </FormField>
          <FormField label="Status">
            <select name="status" value={form.status} onChange={handleChange} className="input">
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="on_leave">On Leave</option>
            </select>
          </FormField>
          <FormField label="Manager">
            <select name="manager_id" value={form.manager_id} onChange={handleChange} className="input">
              <option value="">None</option>
              {managers.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
            </select>
          </FormField>
        </div>

        <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-slate-100">
          <button onClick={() => setModal((m) => ({ ...m, open: false }))} className="btn btn-secondary">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn btn-primary">
            {saving ? <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Saving…</> : modal.mode === 'create' ? 'Create Employee' : 'Save Changes'}
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={confirm.open}
        onClose={() => setConfirm({ open: false, id: null })}
        onConfirm={handleDelete}
        title="Deactivate Employee"
        message="This will mark the employee as inactive. They won't be able to log in. You can reactivate them later."
        confirmLabel="Deactivate"
        danger
      />
    </div>
  );
}
