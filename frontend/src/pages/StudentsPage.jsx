import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { HiOutlinePlus, HiOutlineSearch, HiOutlinePencil, HiOutlineTrash, HiOutlineMail, HiOutlinePhone } from 'react-icons/hi';
import api from '../api/client';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import { formatDate, formatDateInput } from '../utils/format';

const emptyForm = {
  studentId: '', firstName: '', lastName: '', email: '', phone: '', gender: 'Male',
  dateOfBirth: '', department: '', course: '', year: '1', semester: '1', address: '', status: 'Active'
};

export default function StudentsPage() {
  const [items, setItems] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/students', { params: { search, department: filterDept || undefined } });
      setItems(res.data);
    } catch (err) {
      toast.error(err.message || 'Failed to load students.');
    } finally {
      setLoading(false);
    }
  };

  const loadDepts = async () => {
    try {
      const res = await api.get('/departments');
      setDepartments(res.data);
    } catch (e) {
      // non-blocking
    }
  };

  useEffect(() => { loadDepts(); }, []);
  useEffect(() => { load(); }, []);
  useEffect(() => {
    const t = setTimeout(() => { load(); }, 350);
    return () => clearTimeout(t);
  }, [search, filterDept]);

  const openAdd = () => { setEditing(null); setForm(emptyForm); setModalOpen(true); };
  const openEdit = (s) => {
    setEditing(s);
    setForm({
      studentId: s.studentId || '',
      firstName: s.firstName || '',
      lastName: s.lastName || '',
      email: s.email || '',
      phone: s.phone || '',
      gender: s.gender || 'Male',
      dateOfBirth: formatDateInput(s.dateOfBirth),
      department: s.department?._id || s.department || '',
      course: s.course || '',
      year: String(s.year || 1),
      semester: String(s.semester || 1),
      address: s.address || '',
      status: s.status || 'Active'
    });
    setModalOpen(true);
  };

  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, year: Number(form.year), semester: Number(form.semester) };
      if (editing) {
        await api.put(`/students/${editing._id}`, payload);
        toast.success('Student updated successfully.');
      } else {
        await api.post('/students', payload);
        toast.success('Student added successfully.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to save student.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (s) => {
    if (!window.confirm(`Delete student "${s.firstName} ${s.lastName}"? Related attendance, fees and exam records will also be removed.`)) return;
    try {
      await api.delete(`/students/${s._id}`);
      toast.success('Student deleted.');
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to delete student.');
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left">
          <div className="search-box">
            <HiOutlineSearch className="search-icon" />
            <input type="text" placeholder="Search students..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="filter-select" value={filterDept} onChange={(e) => setFilterDept(e.target.value)}>
            <option value="">All Departments</option>
            {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
          </select>
        </div>
        <div className="page-header-actions">
          <span className="count-pill">{items.length} total</span>
          <button className="btn btn-primary" onClick={openAdd}><HiOutlinePlus /> Add Student</button>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Student ID</th>
                <th>Department</th>
                <th>Course</th>
                <th>Year/Sem</th>
                <th>Status</th>
                <th className="th-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" className="table-empty">Loading students...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan="7"><EmptyState title="No students found" description="Add a student to get started." /></td></tr>
              ) : (
                items.map((s) => (
                  <tr key={s._id}>
                    <td>
                      <div className="cell-primary">{s.firstName} {s.lastName}</div>
                      <div className="cell-secondary cell-meta">
                        <span><HiOutlineMail /> {s.email}</span>
                      </div>
                    </td>
                    <td><span className="mono">{s.studentId}</span></td>
                    <td>{s.department?.name || '-'}</td>
                    <td>{s.course}</td>
                    <td>Y{s.year} / S{s.semester}</td>
                    <td><span className={`badge badge-${(s.status || '').toLowerCase()}`}>{s.status}</span></td>
                    <td className="td-actions">
                      <button className="icon-btn" onClick={() => openEdit(s)} title="Edit"><HiOutlinePencil /></button>
                      <button className="icon-btn danger" onClick={() => handleDelete(s)} title="Delete"><HiOutlineTrash /></button>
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
          title={editing ? 'Edit Student' : 'Add New Student'}
          subtitle={editing ? 'Update student information.' : 'Enter student details to enroll a new student.'}
          onClose={() => setModalOpen(false)}
          width="860px"
        >
          <form onSubmit={handleSubmit} className="form">
            <div className="form-grid">
              <div className="form-group">
                <label>Student ID *</label>
                <input name="studentId" value={form.studentId} onChange={handleChange} placeholder="e.g. STU-1006" required />
              </div>
              <div className="form-group">
                <label>First Name *</label>
                <input name="firstName" value={form.firstName} onChange={handleChange} placeholder="First name" required />
              </div>
              <div className="form-group">
                <label>Last Name *</label>
                <input name="lastName" value={form.lastName} onChange={handleChange} placeholder="Last name" required />
              </div>
              <div className="form-group">
                <label>Email *</label>
                <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="student@college.edu" required />
              </div>
              <div className="form-group">
                <label>Phone *</label>
                <input name="phone" value={form.phone} onChange={handleChange} placeholder="Phone number" required />
              </div>
              <div className="form-group">
                <label>Gender *</label>
                <select name="gender" value={form.gender} onChange={handleChange}>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label>Date of Birth *</label>
                <input name="dateOfBirth" type="date" value={form.dateOfBirth} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Department *</label>
                <select name="department" value={form.department} onChange={handleChange} required>
                  <option value="">Select department</option>
                  {departments.map((d) => <option key={d._id} value={d._id}>{d.name} ({d.code})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Course *</label>
                <input name="course" value={form.course} onChange={handleChange} placeholder="e.g. B.Sc Computer Science" required />
              </div>
              <div className="form-group">
                <label>Year *</label>
                <input name="year" type="number" min="1" max="6" value={form.year} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Semester *</label>
                <input name="semester" type="number" min="1" max="12" value={form.semester} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select name="status" value={form.status} onChange={handleChange}>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="Graduated">Graduated</option>
                </select>
              </div>
              <div className="form-group form-group-full">
                <label>Address</label>
                <textarea name="address" value={form.address} onChange={handleChange} placeholder="Student address" rows={2} />
              </div>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : editing ? 'Update Student' : 'Add Student'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
