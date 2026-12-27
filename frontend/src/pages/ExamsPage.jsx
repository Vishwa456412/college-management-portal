import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { HiOutlinePlus, HiOutlineSearch, HiOutlinePencil, HiOutlineTrash } from 'react-icons/hi';
import api from '../api/client';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import { formatDate, formatDateInput } from '../utils/format';

const emptyForm = {
  student: '', examName: '', semester: '1', subject: '', marksObtained: '', totalMarks: '100', examDate: '', remarks: ''
};

export default function ExamsPage() {
  const [items, setItems] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterResult, setFilterResult] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/exams', { params: { search, resultStatus: filterResult || undefined } });
      setItems(res.data);
    } catch (err) {
      toast.error(err.message || 'Failed to load exam results.');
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
  }, [search, filterResult]);

  const openAdd = () => { setEditing(null); setForm(emptyForm); setModalOpen(true); };
  const openEdit = (r) => {
    setEditing(r);
    setForm({
      student: r.student?._id || r.student || '',
      examName: r.examName || '',
      semester: String(r.semester || 1),
      subject: r.subject || '',
      marksObtained: r.marksObtained ?? '',
      totalMarks: r.totalMarks ?? 100,
      examDate: formatDateInput(r.examDate),
      remarks: r.remarks || ''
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
        semester: Number(form.semester),
        marksObtained: Number(form.marksObtained),
        totalMarks: Number(form.totalMarks)
      };
      if (editing) {
        await api.put(`/exams/${editing._id}`, payload);
        toast.success('Exam result updated.');
      } else {
        await api.post('/exams', payload);
        toast.success('Exam result added.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to save exam result.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (r) => {
    if (!window.confirm('Delete this exam result?')) return;
    try {
      await api.delete(`/exams/${r._id}`);
      toast.success('Exam result deleted.');
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to delete exam result.');
    }
  };

  const passCount = items.filter((i) => i.resultStatus === 'Pass').length;
  const failCount = items.filter((i) => i.resultStatus === 'Fail').length;

  return (
    <div className="page">
      <div className="mini-stats">
        <div className="mini-stat"><span className="mini-stat-dot blue" /> Total Results <strong>{items.length}</strong></div>
        <div className="mini-stat"><span className="mini-stat-dot green" /> Pass <strong>{passCount}</strong></div>
        <div className="mini-stat"><span className="mini-stat-dot red" /> Fail <strong>{failCount}</strong></div>
      </div>

      <div className="page-header">
        <div className="page-header-left">
          <div className="search-box">
            <HiOutlineSearch className="search-icon" />
            <input type="text" placeholder="Search by student, exam, subject..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="filter-select" value={filterResult} onChange={(e) => setFilterResult(e.target.value)}>
            <option value="">All Results</option>
            <option value="Pass">Pass</option>
            <option value="Fail">Fail</option>
          </select>
        </div>
        <div className="page-header-actions">
          <button className="btn btn-primary" onClick={openAdd}><HiOutlinePlus /> Add Result</button>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Exam</th>
                <th>Subject</th>
                <th>Marks</th>
                <th>Grade</th>
                <th>Result</th>
                <th>Date</th>
                <th className="th-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="8" className="table-empty">Loading exam results...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan="8"><EmptyState title="No exam results found" description="Add exam results to track student performance." /></td></tr>
              ) : (
                items.map((r) => {
                  const pct = r.totalMarks ? Math.round((r.marksObtained / r.totalMarks) * 100) : 0;
                  return (
                    <tr key={r._id}>
                      <td>
                        <div className="cell-primary">{r.student ? `${r.student.firstName} ${r.student.lastName}` : '-'}</div>
                        <div className="cell-secondary">{r.student?.studentId || ''}</div>
                      </td>
                      <td>
                        <div className="cell-primary">{r.examName}</div>
                        <div className="cell-secondary">Semester {r.semester}</div>
                      </td>
                      <td>{r.subject}</td>
                      <td>
                        <div className="cell-primary">{r.marksObtained} / {r.totalMarks}</div>
                        <div className="cell-secondary">{pct}%</div>
                      </td>
                      <td><span className="grade-badge">{r.grade || '-'}</span></td>
                      <td><span className={`badge badge-${(r.resultStatus || '').toLowerCase()}`}>{r.resultStatus}</span></td>
                      <td>{formatDate(r.examDate)}</td>
                      <td className="td-actions">
                        <button className="icon-btn" onClick={() => openEdit(r)} title="Edit"><HiOutlinePencil /></button>
                        <button className="icon-btn danger" onClick={() => handleDelete(r)} title="Delete"><HiOutlineTrash /></button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <Modal
          title={editing ? 'Edit Exam Result' : 'Add Exam Result'}
          subtitle={editing ? 'Update exam result details.' : 'Record a new exam result.'}
          onClose={() => setModalOpen(false)}
          width="760px"
        >
          <form onSubmit={handleSubmit} className="form">
            <div className="form-grid">
              <div className="form-group form-group-full">
                <label>Student *</label>
                <select name="student" value={form.student} onChange={handleChange} required>
                  <option value="">Select student</option>
                  {students.map((s) => (
                    <option key={s._id} value={s._id}>{s.studentId} - {s.firstName} {s.lastName}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Exam Name *</label>
                <input name="examName" value={form.examName} onChange={handleChange} placeholder="e.g. Midterm, Final" required />
              </div>
              <div className="form-group">
                <label>Semester *</label>
                <input name="semester" type="number" min="1" max="12" value={form.semester} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Subject *</label>
                <input name="subject" value={form.subject} onChange={handleChange} placeholder="e.g. Data Structures" required />
              </div>
              <div className="form-group">
                <label>Exam Date *</label>
                <input name="examDate" type="date" value={form.examDate} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Marks Obtained *</label>
                <input name="marksObtained" type="number" min="0" value={form.marksObtained} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Total Marks *</label>
                <input name="totalMarks" type="number" min="1" value={form.totalMarks} onChange={handleChange} required />
              </div>
              <div className="form-group form-group-full">
                <label>Remarks</label>
                <textarea name="remarks" value={form.remarks} onChange={handleChange} rows={2} placeholder="Optional notes..." />
              </div>
            </div>
            <p className="form-hint">Grade and pass/fail status are calculated automatically based on marks.</p>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editing ? 'Update Result' : 'Add Result'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
