import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { HiOutlinePlus, HiOutlineSearch, HiOutlinePencil, HiOutlineTrash } from 'react-icons/hi';
import api from '../api/client';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import { formatDate, formatDateInput } from '../utils/format';

const todayStr = () => formatDateInput(new Date());

const emptyForm = { student: '', date: todayStr(), status: 'Present', subject: '', remarks: '' };

export default function AttendancePage() {
  const [items, setItems] = useState([]);
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/attendance', {
        params: {
          search,
          department: filterDept || undefined,
          status: filterStatus || undefined,
          date: filterDate || undefined
        }
      });
      setItems(res.data);
    } catch (err) {
      toast.error(err.message || 'Failed to load attendance records.');
    } finally {
      setLoading(false);
    }
  };

  const loadRefs = async () => {
    try {
      const [sRes, dRes] = await Promise.all([api.get('/students'), api.get('/departments')]);
      setStudents(sRes.data);
      setDepartments(dRes.data);
    } catch (e) { /* ignore */ }
  };

  useEffect(() => { loadRefs(); }, []);
  useEffect(() => { load(); }, []);
  useEffect(() => {
    const t = setTimeout(() => { load(); }, 350);
    return () => clearTimeout(t);
  }, [search, filterDept, filterStatus, filterDate]);

  const openAdd = () => { setEditing(null); setForm({ ...emptyForm, date: todayStr() }); setModalOpen(true); };
  const openEdit = (r) => {
    setEditing(r);
    setForm({
      student: r.student?._id || r.student || '',
      date: formatDateInput(r.date),
      status: r.status || 'Present',
      subject: r.subject || '',
      remarks: r.remarks || ''
    });
    setModalOpen(true);
  };

  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.student || !form.date || !form.subject) {
      toast.error('Student, date, and subject are required.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/attendance/${editing._id}`, form);
        toast.success('Attendance record updated.');
      } else {
        await api.post('/attendance', form);
        toast.success('Attendance marked successfully.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to save attendance.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (r) => {
    if (!window.confirm('Delete this attendance record?')) return;
    try {
      await api.delete(`/attendance/${r._id}`);
      toast.success('Attendance record deleted.');
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to delete record.');
    }
  };

  const summary = {
    present: items.filter((i) => i.status === 'Present').length,
    absent: items.filter((i) => i.status === 'Absent').length,
    late: items.filter((i) => i.status === 'Late').length
  };

  return (
    <div className="page">
      <div className="mini-stats">
        <div className="mini-stat"><span className="mini-stat-dot green" /> Present <strong>{summary.present}</strong></div>
        <div className="mini-stat"><span className="mini-stat-dot red" /> Absent <strong>{summary.absent}</strong></div>
        <div className="mini-stat"><span className="mini-stat-dot amber" /> Late <strong>{summary.late}</strong></div>
      </div>

      <div className="page-header">
        <div className="page-header-left">
          <div className="search-box">
            <HiOutlineSearch className="search-icon" />
            <input type="text" placeholder="Search by student or subject..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="filter-select" value={filterDept} onChange={(e) => setFilterDept(e.target.value)}>
            <option value="">All Departments</option>
            {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
          </select>
          <select className="filter-select" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="">All Status</option>
            <option value="Present">Present</option>
            <option value="Absent">Absent</option>
            <option value="Late">Late</option>
            <option value="Excused">Excused</option>
          </select>
          <input type="date" className="filter-select" value={filterDate} onChange={(e) => setFilterDate(e.target.value)} />
        </div>
        <div className="page-header-actions">
          <button className="btn btn-primary" onClick={openAdd}><HiOutlinePlus /> Mark Attendance</button>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Department</th>
                <th>Subject</th>
                <th>Date</th>
                <th>Status</th>
                <th>Remarks</th>
                <th className="th-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" className="table-empty">Loading attendance...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan="7"><EmptyState title="No attendance records" description="Mark attendance to see records here." /></td></tr>
              ) : (
                items.map((r) => (
                  <tr key={r._id}>
                    <td>
                      <div className="cell-primary">{r.student ? `${r.student.firstName} ${r.student.lastName}` : 'Unknown'}</div>
                      <div className="cell-secondary">{r.student?.studentId || '-'}</div>
                    </td>
                    <td>{r.department?.name || '-'}</td>
                    <td>{r.subject}</td>
                    <td>{formatDate(r.date)}</td>
                    <td><span className={`badge badge-${(r.status || '').toLowerCase()}`}>{r.status}</span></td>
                    <td className="muted">{r.remarks || '-'}</td>
                    <td className="td-actions">
                      <button className="icon-btn" onClick={() => openEdit(r)} title="Edit"><HiOutlinePencil /></button>
                      <button className="icon-btn danger" onClick={() => handleDelete(r)} title="Delete"><HiOutlineTrash /></button>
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
          title={editing ? 'Edit Attendance' : 'Mark Attendance'}
          subtitle={editing ? 'Update attendance record.' : 'Record attendance for a student.'}
          onClose={() => setModalOpen(false)}
          width="640px"
        >
          <form onSubmit={handleSubmit} className="form">
            <div className="form-grid">
              <div className="form-group form-group-full">
                <label>Student *</label>
                <select name="student" value={form.student} onChange={handleChange} required>
                  <option value="">Select student</option>
                  {students.map((s) => (
                    <option key={s._id} value={s._id}>{s.studentId} - {s.firstName} {s.lastName} ({s.department?.code || 'N/A'})</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Date *</label>
                <input name="date" type="date" value={form.date} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Status *</label>
                <select name="status" value={form.status} onChange={handleChange}>
                  <option value="Present">Present</option>
                  <option value="Absent">Absent</option>
                  <option value="Late">Late</option>
                  <option value="Excused">Excused</option>
                </select>
              </div>
              <div className="form-group form-group-full">
                <label>Subject *</label>
                <input name="subject" value={form.subject} onChange={handleChange} placeholder="e.g. Data Structures" required />
              </div>
              <div className="form-group form-group-full">
                <label>Remarks</label>
                <textarea name="remarks" value={form.remarks} onChange={handleChange} rows={2} placeholder="Optional notes..." />
              </div>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editing ? 'Update Record' : 'Save Attendance'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
