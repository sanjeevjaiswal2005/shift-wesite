import { useState } from 'react';
import { User, Mail, Building2, MapPin, Briefcase, Calendar, Shield } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/common';

const ROLE_COLORS = {
  admin:    'bg-violet-100 text-violet-700 border-violet-200',
  manager:  'bg-sky-100 text-sky-700 border-sky-200',
  employee: 'bg-emerald-100 text-emerald-700 border-emerald-200',
};

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: user?.name || '',
    department: user?.department || '',
    branch: user?.branch || '',
    designation: user?.designation || '',
  });

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/employees/${user._id}`, form);
      await refreshUser();
      toast.success('Profile updated');
      setEditing(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update');
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-fade-in">
      <div>
        <h1 className="page-title">My Profile</h1>
        <p className="page-sub">Manage your personal information</p>
      </div>

      {/* Profile card */}
      <div className="card p-6">
        <div className="flex items-start gap-5 mb-6">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-700 flex items-center justify-center text-white text-3xl font-bold shadow-lg shadow-brand-200 flex-shrink-0">
            {user.name?.[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-bold text-slate-900">{user.name}</h2>
            <p className="text-slate-500 text-sm mt-0.5">{user.email}</p>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <span className={`badge border ${ROLE_COLORS[user.role]} capitalize`}>
                <Shield size={10} className="mr-1" />{user.role}
              </span>
              <StatusBadge status={user.status} />
            </div>
          </div>
          <button
            onClick={() => setEditing((e) => !e)}
            className="btn btn-secondary btn-sm flex-shrink-0"
          >
            {editing ? 'Cancel' : 'Edit Profile'}
          </button>
        </div>

        {editing ? (
          <div className="space-y-4 border-t border-slate-100 pt-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Full Name</label>
                <input name="name" value={form.name} onChange={handleChange} className="input" />
              </div>
              <div>
                <label className="label">Department</label>
                <input name="department" value={form.department} onChange={handleChange} className="input" placeholder="Engineering" />
              </div>
              <div>
                <label className="label">Branch</label>
                <input name="branch" value={form.branch} onChange={handleChange} className="input" placeholder="HQ" />
              </div>
              <div>
                <label className="label">Designation</label>
                <input name="designation" value={form.designation} onChange={handleChange} className="input" placeholder="Developer" />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setEditing(false)} className="btn btn-secondary">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="btn btn-primary">
                {saving ? <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Saving…</> : 'Save Changes'}
              </button>
            </div>
          </div>
        ) : (
          <div className="border-t border-slate-100 pt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { icon: Mail,       label: 'Email',       value: user.email },
              { icon: Building2,  label: 'Department',  value: user.department || '—' },
              { icon: MapPin,     label: 'Branch',      value: user.branch || '—' },
              { icon: Briefcase,  label: 'Designation', value: user.designation || '—' },
              { icon: Calendar,   label: 'Joined',      value: user.joining_date ? format(new Date(user.joining_date), 'MMMM d, yyyy') : '—' },
              { icon: User,       label: 'Manager',     value: user.manager_id?.name || '—' },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Icon size={15} className="text-slate-400" />
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-medium">{label}</p>
                  <p className="text-sm text-slate-800 font-medium mt-0.5">{value}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Account info */}
      <div className="card p-5">
        <h3 className="font-semibold text-slate-900 mb-4">Account Information</h3>
        <div className="space-y-3 text-sm">
          <div className="flex justify-between py-2 border-b border-slate-50">
            <span className="text-slate-500">User ID</span>
            <span className="font-mono text-xs text-slate-400 bg-slate-50 px-2 py-0.5 rounded">{user._id}</span>
          </div>
          <div className="flex justify-between py-2 border-b border-slate-50">
            <span className="text-slate-500">Account Status</span>
            <StatusBadge status={user.status} />
          </div>
          <div className="flex justify-between py-2">
            <span className="text-slate-500">Member Since</span>
            <span className="text-slate-700 font-medium">{format(new Date(user.createdAt || user.joining_date || Date.now()), 'MMMM yyyy')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
