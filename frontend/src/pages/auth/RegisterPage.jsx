import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Zap } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'employee', department: '', branch: '', designation: '' });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) { toast.error('Please fill required fields'); return; }
    if (form.password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    setLoading(true);
    try {
      await register(form);
      toast.success('Account created!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const field = (name, label, type = 'text', required = false, placeholder = '') => (
    <div>
      <label className="block text-sm font-medium text-slate-300 mb-1.5">
        {label} {required && <span className="text-red-400">*</span>}
      </label>
      <input
        name={name} type={type} value={form[name]}
        onChange={handleChange} placeholder={placeholder || label} required={required}
        className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white
          placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition"
      />
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-brand-900 to-slate-900 flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-brand-600/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-brand-400/10 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-lg">
        <div className="bg-white/[0.03] backdrop-blur-sm border border-white/10 rounded-3xl p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center shadow-lg shadow-brand-600/30">
              <Zap size={20} className="text-white" />
            </div>
            <span className="text-white font-bold text-xl tracking-tight">ShiftPro</span>
          </div>

          <h2 className="text-white text-2xl font-bold mb-1">Create account</h2>
          <p className="text-slate-400 text-sm mb-6">Join your team's workspace</p>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              {field('name', 'Full Name', 'text', true, 'John Doe')}
              {field('email', 'Email', 'email', true, 'you@company.com')}
            </div>
            {field('password', 'Password', 'password', true, '••••••••')}
            <div className="grid grid-cols-2 gap-3">
              {field('department', 'Department', 'text', false, 'Engineering')}
              {field('branch', 'Branch', 'text', false, 'HQ')}
            </div>
            <div className="grid grid-cols-2 gap-3">
              {field('designation', 'Designation', 'text', false, 'Developer')}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Role</label>
                <select
                  name="role" value={form.role} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm
                    focus:outline-none focus:ring-2 focus:ring-brand-500 transition"
                >
                  <option value="employee" className="bg-slate-800">Employee</option>
                  <option value="manager" className="bg-slate-800">Manager</option>
                  <option value="admin" className="bg-slate-800">Admin</option>
                </select>
              </div>
            </div>

            <button
              type="submit" disabled={loading}
              className="w-full py-3 mt-2 rounded-xl bg-brand-600 text-white font-semibold text-sm
                hover:bg-brand-700 transition-all shadow-lg shadow-brand-600/30
                disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loading ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Creating…</> : 'Create account'}
            </button>
          </form>

          <p className="text-center text-slate-500 text-sm mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-brand-400 hover:text-brand-300 font-medium transition">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
