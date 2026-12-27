import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { HiOutlinePlus, HiOutlineSearch, HiOutlinePencil, HiOutlineTrash, HiOutlineMail } from 'react-icons/hi';
import api from '../api/client';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import { formatDate, formatDateInput, formatCurrency } from '../utils/format';

const emptyForm = {
  facultyId: '', firstName: '', lastName: '', email: '', phone: '', gender: 'Male',
  department: '', designation: '', qualification: '', experienceYears: '0', joiningDate: '', salary: '', status: 'Active'
};

export default function FacultyPage() {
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
      const res = await api.get('/faculty', { params: { search, department: filterDept || undefined } });
      setItems(res.data);
    } catch (err) {
      toast.error(err.message || 'Failed to load faculty.');
    } finally {
      setLoading(false);
    }
  };

  const loadDepts = async () => {
    try {
      const res = await api.get('/departments');
      setDepartments(res.data);
    } catch (e) { /* ignore */ }
  };

  useEffect(() => { loadDepts(); }, []);
  useEffect(() => { load(); }, []);
  useEffect(() => {
    const t = setTimeout(() => { load(); }, 350);
    return () => clearTimeout(t);
  }, [search, filterDept]);

  const openAdd = () => { setEditing(null); setForm(emptyForm); setModalOpen(true); };
  const openEdit = (f) => {
    setEditing(f);
    setForm({
      facultyId: f.facultyId || '',
      firstName: f.firstName || '',
      lastName: f.lastName || '',
      email: f.email || '',
      phone: f.phone || '',
      gender: f.gender || 'Male',
      department: f.department?._id || f.department || '',
      designation: f.designation || '',
      qualification: f.qualification || '',
      experienceYears: String(f.experienceYears ?? 0),
      joiningDate: formatDateInput(f.joiningDate),
      salary: f.salary ?? '',
      status: f.status || 'Active'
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
        experienceYears: Number(form.experienceYears || 0),
        salary: form.salary === '' ? 0 : Number(form.salary)
      };
      if (editing) {
        await api.put(`/faculty/${editing._id}`, payload);
        toast.success('Faculty member updated successfully.');
      } else {
        await api.post('/faculty', payload);
        toast.success('Faculty member added successfully.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to save faculty member.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (f) => {
    if (!window.confirm(`Delete faculty member "${f.firstName} ${f.lastName}"?`)) return;
    try {
      await api.delete(`/faculty/${f._id}`);
      toast.success('Faculty member deleted.');
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to delete faculty member.');
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left">
          <div className="search-box">
            <HiOutlineSearch className="search-icon" />
            <input type="text" placeholder="Search faculty..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="filter-select" value={filterDept} onChange={(e) => setFilterDept(e.target.value)}>
            <option value="">All Departments</option>
            {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
          </select>
        </div>
        <div className="page-header-actions">
          <span className="count-pill">{items.length} total</span>
          <button className="btn btn-primary" onClick={openAdd}><HiOutlinePlus /> Add Faculty</button>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Faculty Member</th>
                <th>Faculty ID</th>
                <th>Department</th>
                <th>Designation</th>
                <th>Experience</th>
                <th>Status</th>
                <th className="th-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" className="table-empty">Loading faculty...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan="7"><EmptyState title="No faculty found" description="Add a faculty member to get started." /></td></tr>
              ) : (
                items.map((f) => (
                  <tr key={f._id}>
                    <td>
                      <div className="cell-primary">{f.firstName} {f.lastName}</div>
                      <div className="cell-secondary cell-meta"><span><HiOutlineMail /> {f.email}</span></div>
                    </td>
                    <td><span className="mono">{f.facultyId}</span></td>
                    <td>{f.department?.name || '-'}</td>
                    <td>{f.designation}</td>
                    <td>{f.experienceYears ?? 0} yrs</td>
                    <td><span className={`badge badge-${(f.status || '').toLowerCase().replace(/\s+/g, '-')}`}>{f.status}</span></td>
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
          title={editing ? 'Edit Faculty Member' : 'Add New Faculty Member'}
          subtitle={editing ? 'Update faculty information.' : 'Add a new faculty member to the portal.'}
          onClose={() => setModalOpen(false)}
          width="860px"
        >
          <form onSubmit={handleSubmit} className="form">
            <div className="form-grid">
              <div className="form-group">
                <label>Faculty ID *</label>
                <input name="facultyId" value={form.facultyId} onChange={handleChange} placeholder="e.g. FAC-2005" required />
              </div>
              <div className="form-group">
                <label>First Name *</label>
                <input name="firstName" value={form.firstName} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Last Name *</label>
                <input name="lastName" value={form.lastName} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Email *</label>
                <input name="email" type="email" value={form.email} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Phone *</label>
                <input name="phone" value={form.phone} onChange={handleChange} required />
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
                <label>Department *</label>
                <select name="department" value={form.department} onChange={handleChange} required>
                  <option value="">Select department</option>
                  {departments.map((d) => <option key={d._id} value={d._id}>{d.name} ({d.code})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Designation *</label>
                <input name="designation" value={form.designation} onChange={handleChange} placeholder="e.g. Professor" required />
              </div>
              <div className="form-group">
                <label>Qualification</label>
                <input name="qualification" value={form.qualification} onChange={handleChange} placeholder="e.g. PhD Computer Science" />
              </div>
              <div className="form-group">
                <label>Experience (years)</label>
                <input name="experienceYears" type="number" min="0" value={form.experienceYears} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label>Joining Date</label>
                <input name="joiningDate" type="date" value={form.joiningDate} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label>Salary (USD)</label>
                <input name="salary" type="number" min="0" value={form.salary} onChange={handleChange} placeholder="e.g. 75000" />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select name="status" value={form.status} onChange={handleChange}>
                  <option value="Active">Active</option>
                  <option value="On Leave">On Leave</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : editing ? 'Update Faculty' : 'Add Faculty'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
