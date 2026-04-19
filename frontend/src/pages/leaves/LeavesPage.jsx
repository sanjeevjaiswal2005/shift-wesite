import { useState } from 'react';
import { Plus, CheckCircle, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useFetch } from '../../hooks/useApi';
import { Modal, StatusBadge, Pagination, EmptyState, PageSpinner, FormField } from '../../components/common';
import { useAuth } from '../../context/AuthContext';

const EMPTY_FORM = { leave_type: 'annual', start_date: '', end_date: '', reason: '' };

const LEAVE_TYPES = ['annual','sick','casual','maternity','paternity','unpaid','other'];

export default function LeavesPage() {
  const { canManage, isEmployee } = useAuth();
  const [page, setPage] = useState(1);
  const [filterStatus, setFilterStatus] = useState('');

  const { data, pagination, loading, refetch } = useFetch('/leaves', { page, limit: 12, status: filterStatus }, [page, filterStatus]);

  const [applyModal, setApplyModal] = useState(false);
  const [reviewModal, setReviewModal] = useState({ open: false, leave: null, action: '' });
  const [form, setForm] = useState(EMPTY_FORM);
  const [reviewNote, setReviewNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((err) => ({ ...err, [name]: '' }));
  };

  const validate = () => {
    const e = {};
    if (!form.start_date) e.start_date = 'Start date required';
    if (!form.end_date) e.end_date = 'End date required';
    if (!form.reason.trim()) e.reason = 'Reason required';
    if (form.end_date && form.start_date && form.end_date < form.start_date) e.end_date = 'End date must be after start';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleApply = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      await api.post('/leaves', form);
      toast.success('Leave application submitted');
      setApplyModal(false);
      setForm(EMPTY_FORM);
      refetch();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit');
    } finally {
      setSaving(false);
    }
  };

  const handleReview = async () => {
    setSaving(true);
    try {
      await api.patch(`/leaves/${reviewModal.leave._id}/review`, {
        status: reviewModal.action,
        rejection_reason: reviewNote,
      });
      toast.success(`Leave ${reviewModal.action}`);
      setReviewModal({ open: false, leave: null, action: '' });
      setReviewNote('');
      refetch();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (id) => {
    try {
      await api.patch(`/leaves/${id}/cancel`);
      toast.success('Leave cancelled');
      refetch();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const leaves = data || [];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="page-title">Leave Management</h1>
          <p className="page-sub">{canManage ? 'Review and manage leave requests' : 'Apply for and track your leaves'}</p>
        </div>
        <button onClick={() => { setForm(EMPTY_FORM); setErrors({}); setApplyModal(true); }} className="btn btn-primary">
          <Plus size={16} /> Apply for Leave
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4 flex gap-3 flex-wrap items-center">
        <select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }} className="input w-auto">
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {/* Cards grid */}
      {loading ? <PageSpinner /> : leaves.length === 0 ? (
        <EmptyState title="No leave requests" description="Leave requests will appear here"
          action={<button onClick={() => setApplyModal(true)} className="btn btn-primary btn-sm"><Plus size={14}/>Apply for Leave</button>} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {leaves.map((leave) => (
            <LeaveCard
              key={leave._id}
              leave={leave}
              canManage={canManage}
              onApprove={() => setReviewModal({ open: true, leave, action: 'approved' })}
              onReject={() => setReviewModal({ open: true, leave, action: 'rejected' })}
              onCancel={() => handleCancel(leave._id)}
            />
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="card"><Pagination pagination={pagination} onPageChange={setPage} /></div>
      )}

      {/* Apply Modal */}
      <Modal isOpen={applyModal} onClose={() => setApplyModal(false)} title="Apply for Leave">
        <div className="space-y-4">
          <FormField label="Leave Type" required>
            <select name="leave_type" value={form.leave_type} onChange={handleChange} className="input">
              {LEAVE_TYPES.map((t) => <option key={t} value={t} className="capitalize">{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
            </select>
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Start Date" error={errors.start_date} required>
              <input type="date" name="start_date" value={form.start_date} onChange={handleChange}
                className={`input ${errors.start_date ? 'input-error' : ''}`} min={new Date().toISOString().split('T')[0]} />
            </FormField>
            <FormField label="End Date" error={errors.end_date} required>
              <input type="date" name="end_date" value={form.end_date} onChange={handleChange}
                className={`input ${errors.end_date ? 'input-error' : ''}`} min={form.start_date || new Date().toISOString().split('T')[0]} />
            </FormField>
          </div>
          {form.start_date && form.end_date && form.end_date >= form.start_date && (
            <p className="text-sm text-brand-600 font-medium">
              📅 Duration: {Math.ceil((new Date(form.end_date) - new Date(form.start_date)) / (1000*60*60*24)) + 1} day(s)
            </p>
          )}
          <FormField label="Reason" error={errors.reason} required>
            <textarea name="reason" value={form.reason} onChange={handleChange} rows={3} maxLength={500}
              className={`input resize-none ${errors.reason ? 'input-error' : ''}`} placeholder="Briefly describe the reason for leave…" />
            <p className="text-xs text-slate-400 mt-1 text-right">{form.reason.length}/500</p>
          </FormField>
        </div>
        <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-slate-100">
          <button onClick={() => setApplyModal(false)} className="btn btn-secondary">Cancel</button>
          <button onClick={handleApply} disabled={saving} className="btn btn-primary">
            {saving ? <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Submitting…</> : 'Submit Application'}
          </button>
        </div>
      </Modal>

      {/* Review Modal */}
      <Modal isOpen={reviewModal.open} onClose={() => setReviewModal({ open: false, leave: null, action: '' })}
        title={reviewModal.action === 'approved' ? '✅ Approve Leave' : '❌ Reject Leave'}>
        {reviewModal.leave && (
          <div className="space-y-4">
            <div className="p-4 bg-slate-50 rounded-xl space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Employee</span>
                <span className="font-medium">{reviewModal.leave.employee_id?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Type</span>
                <span className="font-medium capitalize">{reviewModal.leave.leave_type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Duration</span>
                <span className="font-medium">{reviewModal.leave.total_days} day(s)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Dates</span>
                <span className="font-medium">
                  {format(new Date(reviewModal.leave.start_date), 'MMM d')} – {format(new Date(reviewModal.leave.end_date), 'MMM d, yyyy')}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200">
                <span className="text-slate-500">Reason: </span>{reviewModal.leave.reason}
              </div>
            </div>

            {reviewModal.action === 'rejected' && (
              <FormField label="Rejection Reason" required>
                <textarea value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} rows={2}
                  className="input resize-none" placeholder="Explain why the leave is rejected…" />
              </FormField>
            )}

            <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
              <button onClick={() => setReviewModal({ open: false, leave: null, action: '' })} className="btn btn-secondary">Cancel</button>
              <button
                onClick={handleReview}
                disabled={saving || (reviewModal.action === 'rejected' && !reviewNote.trim())}
                className={`btn ${reviewModal.action === 'approved' ? 'btn-primary' : 'btn-danger'}`}
              >
                {saving ? <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"/> : reviewModal.action === 'approved' ? '✅ Approve' : '❌ Reject'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function LeaveCard({ leave, canManage, onApprove, onReject, onCancel }) {
  const leaveTypeColors = {
    annual: 'bg-brand-50 text-brand-700', sick: 'bg-red-50 text-red-600',
    casual: 'bg-amber-50 text-amber-700', maternity: 'bg-pink-50 text-pink-700',
    paternity: 'bg-sky-50 text-sky-700', unpaid: 'bg-slate-100 text-slate-600', other: 'bg-slate-100 text-slate-600',
  };

  return (
    <div className="card p-5 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 font-semibold flex items-center justify-center flex-shrink-0">
            {leave.employee_id?.name?.[0]}
          </div>
          <div>
            <p className="font-semibold text-slate-800 text-sm leading-tight">{leave.employee_id?.name}</p>
            <p className="text-xs text-slate-400">{leave.employee_id?.department}</p>
          </div>
        </div>
        <StatusBadge status={leave.status} />
      </div>

      {/* Details */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className={`badge ${leaveTypeColors[leave.leave_type] || 'bg-slate-100 text-slate-600'} capitalize`}>
            {leave.leave_type}
          </span>
          <span className="text-xs font-semibold text-slate-600">{leave.total_days} day{leave.total_days !== 1 ? 's' : ''}</span>
        </div>
        <div className="text-xs text-slate-500">
          {format(new Date(leave.start_date), 'MMM d')} – {format(new Date(leave.end_date), 'MMM d, yyyy')}
        </div>
        <p className="text-xs text-slate-600 line-clamp-2">{leave.reason}</p>
      </div>

      {/* Footer actions */}
      {leave.status === 'pending' && (
        <div className="flex gap-2 pt-2 border-t border-slate-50">
          {canManage && (
            <>
              <button onClick={onApprove} className="btn btn-sm flex-1 bg-emerald-500 text-white hover:bg-emerald-600 !rounded-lg">
                <CheckCircle size={13} /> Approve
              </button>
              <button onClick={onReject} className="btn btn-sm flex-1 btn-danger !rounded-lg">
                <XCircle size={13} /> Reject
              </button>
            </>
          )}
          {!canManage && (
            <button onClick={onCancel} className="btn btn-sm btn-secondary text-red-500 flex-1 !rounded-lg">
              Cancel Request
            </button>
          )}
        </div>
      )}

      {leave.status === 'rejected' && leave.rejection_reason && (
        <div className="pt-2 border-t border-slate-50">
          <p className="text-xs text-red-500"><span className="font-medium">Reason: </span>{leave.rejection_reason}</p>
        </div>
      )}

      {leave.reviewed_by && (
        <p className="text-[10px] text-slate-400">
          Reviewed by {leave.reviewed_by?.name} · {leave.reviewed_at && format(new Date(leave.reviewed_at), 'MMM d')}
        </p>
      )}
    </div>
  );
}
