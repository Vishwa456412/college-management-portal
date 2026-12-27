import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { HiOutlinePlus, HiOutlineSearch, HiOutlinePencil, HiOutlineTrash } from 'react-icons/hi';
import api from '../api/client';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import { formatDate, formatDateInput, formatCurrency } from '../utils/format';

const genReceipt = () => `RCPT-${Date.now().toString().slice(-6)}`;

const emptyForm = () => ({
  receiptNo: genReceipt(),
  student: '',
  feeType: 'Tuition',
  amount: '',
  amountPaid: '0',
  dueDate: '',
  paidDate: '',
  paymentMethod: 'Pending',
  remarks: ''
});

export default function FeesPage() {
  const [items, setItems] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/fees', { params: { search, status: filterStatus || undefined } });
      setItems(res.data);
    } catch (err) {
      toast.error(err.message || 'Failed to load fees.');
    } finally {
      setLoading(false);
    }
  };

  const loadStudents = async () => {
    try {
      const res = await api.get('/students');
      setStudents(res.data);
    } catch (e) { /* ignore */ }
  };

  useEffect(() => { loadStudents(); }, []);
  useEffect(() => { load(); }, []);
  useEffect(() => {
    const t = setTimeout(() => { load(); }, 350);
    return () => clearTimeout(t);
  }, [search, filterStatus]);

  const openAdd = () => { setEditing(null); setForm(emptyForm()); setModalOpen(true); };
  const openEdit = (f) => {
    setEditing(f);
    setForm({
      receiptNo: f.receiptNo || '',
      student: f.student?._id || f.student || '',
      feeType: f.feeType || 'Tuition',
      amount: f.amount ?? '',
      amountPaid: f.amountPaid ?? 0,
      dueDate: formatDateInput(f.dueDate),
      paidDate: formatDateInput(f.paidDate),
      paymentMethod: f.paymentMethod || 'Pending',
      remarks: f.remarks || ''
    });
    setModalOpen(true);
  };

  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        amount: Number(form.amount),
        amountPaid: Number(form.amountPaid || 0),
        paidDate: form.paidDate || null
      };
      if (editing) {
        await api.put(`/fees/${editing._id}`, payload);
        toast.success('Fee record updated.');
      } else {
        await api.post('/fees', payload);
        toast.success('Fee record created.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to save fee record.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (f) => {
    if (!window.confirm(`Delete fee record ${f.receiptNo}?`)) return;
    try {
      await api.delete(`/fees/${f._id}`);
      toast.success('Fee record deleted.');
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to delete fee record.');
    }
  };

  const totals = {
    billed: items.reduce((s, i) => s + Number(i.amount || 0), 0),
    collected: items.reduce((s, i) => s + Number(i.amountPaid || 0), 0),
  };
  totals.pending = Math.max(totals.billed - totals.collected, 0);

  return (
    <div className="page">
      <div className="mini-stats">
        <div className="mini-stat"><span className="mini-stat-dot blue" /> Billed <strong>{formatCurrency(totals.billed)}</strong></div>
        <div className="mini-stat"><span className="mini-stat-dot green" /> Collected <strong>{formatCurrency(totals.collected)}</strong></div>
        <div className="mini-stat"><span className="mini-stat-dot amber" /> Pending <strong>{formatCurrency(totals.pending)}</strong></div>
      </div>

      <div className="page-header">
        <div className="page-header-left">
          <div className="search-box">
            <HiOutlineSearch className="search-icon" />
            <input type="text" placeholder="Search by receipt, student, fee type..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="filter-select" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="">All Status</option>
            <option value="Paid">Paid</option>
            <option value="Partial">Partial</option>
            <option value="Pending">Pending</option>
            <option value="Overdue">Overdue</option>
          </select>
        </div>
        <div className="page-header-actions">
          <button className="btn btn-primary" onClick={openAdd}><HiOutlinePlus /> Add Fee Record</button>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Receipt</th>
                <th>Student</th>
                <th>Fee Type</th>
                <th>Amount</th>
                <th>Paid</th>
                <th>Due Date</th>
                <th>Status</th>
                <th className="th-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="8" className="table-empty">Loading fee records...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan="8"><EmptyState title="No fee records found" description="Add a fee record to track payments." /></td></tr>
              ) : (
                items.map((f) => (
                  <tr key={f._id}>
                    <td><span className="mono">{f.receiptNo}</span></td>
                    <td>
                      <div className="cell-primary">{f.student ? `${f.student.firstName} ${f.student.lastName}` : '-'}</div>
                      <div className="cell-secondary">{f.student?.studentId || ''}</div>
                    </td>
                    <td>{f.feeType}</td>
                    <td>{formatCurrency(f.amount)}</td>
                    <td>{formatCurrency(f.amountPaid)}</td>
                    <td>{formatDate(f.dueDate)}</td>
                    <td><span className={`badge badge-${(f.status || '').toLowerCase()}`}>{f.status}</span></td>
                    <td className="td-actions">
                      <button className="icon-btn" onClick={() => openEdit(f)} title="Edit"><HiOutlinePencil /></button>
                      <button className="icon-btn danger" onClick={() => handleDelete(f)} title="Delete"><HiOutlineTrash /></button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <Modal
          title={editing ? 'Edit Fee Record' : 'Add Fee Record'}
          subtitle={editing ? 'Update payment details.' : 'Create a new fee record for a student.'}
          onClose={() => setModalOpen(false)}
          width="760px"
        >
          <form onSubmit={handleSubmit} className="form">
            <div className="form-grid">
              <div className="form-group">
                <label>Receipt No. *</label>
                <input name="receiptNo" value={form.receiptNo} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Student *</label>
                <select name="student" value={form.student} onChange={handleChange} required>
                  <option value="">Select student</option>
                  {students.map((s) => (
                    <option key={s._id} value={s._id}>{s.studentId} - {s.firstName} {s.lastName}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Fee Type *</label>
                <select name="feeType" value={form.feeType} onChange={handleChange}>
                  <option value="Tuition">Tuition</option>
                  <option value="Hostel">Hostel</option>
                  <option value="Library">Library</option>
                  <option value="Exam">Exam</option>
                  <option value="Transport">Transport</option>
                  <option value="Laboratory">Laboratory</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label>Total Amount (USD) *</label>
                <input name="amount" type="number" min="0" step="0.01" value={form.amount} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Amount Paid (USD)</label>
                <input name="amountPaid" type="number" min="0" step="0.01" value={form.amountPaid} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label>Due Date *</label>
                <input name="dueDate" type="date" value={form.dueDate} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Paid Date</label>
                <input name="paidDate" type="date" value={form.paidDate} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label>Payment Method</label>
                <select name="paymentMethod" value={form.paymentMethod} onChange={handleChange}>
                  <option value="Pending">Pending</option>
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="UPI">UPI</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>
              <div className="form-group form-group-full">
                <label>Remarks</label>
                <textarea name="remarks" value={form.remarks} onChange={handleChange} rows={2} placeholder="Optional notes..." />
              </div>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editing ? 'Update Fee' : 'Create Fee Record'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
