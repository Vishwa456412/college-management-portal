import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { HiOutlinePlus, HiOutlineSearch, HiOutlinePencil, HiOutlineTrash } from 'react-icons/hi';
import api from '../api/client';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import { formatDate } from '../utils/format';

const emptyForm = { name: '', code: '', headOfDepartment: '', description: '', status: 'Active' };

export default function DepartmentsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/departments', { params: { search } });
      setItems(res.data);
    } catch (err) {
      toast.error(err.message || 'Failed to load departments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []); // initial
  useEffect(() => {
    const t = setTimeout(() => { load(); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const openAdd = () => { setEditing(null); setForm(emptyForm); setModalOpen(true); };
  const openEdit = (dept) => {
    setEditing(dept);
    setForm({
      name: dept.name || '',
      code: dept.code || '',
      headOfDepartment: dept.headOfDepartment || '',
      description: dept.description || '',
      status: dept.status || 'Active'
    });
    setModalOpen(true);
  };

  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.code.trim()) {
      toast.error('Department name and code are required.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/departments/${editing._id}`, form);
        toast.success('Department updated successfully.');
      } else {
        await api.post('/departments', form);
        toast.success('Department created successfully.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to save department.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (dept) => {
    if (!window.confirm(`Delete department "${dept.name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/departments/${dept._id}`);
      toast.success('Department deleted.');
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to delete department.');
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div className="search-box">
          <HiOutlineSearch className="search-icon" />
          <input
            type="text"
            placeholder="Search departments..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="page-header-actions">
          <span className="count-pill">{items.length} total</span>
          <button className="btn btn-primary" onClick={openAdd}>
            <HiOutlinePlus /> Add Department
          </button>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Department</th>
                <th>Code</th>
                <th>Head of Department</th>
                <th>Status</th>
                <th>Created</th>
                <th className="th-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" className="table-empty">Loading departments...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan="6"><EmptyState title="No departments found" description="Create a department to get started." /></td></tr>
              ) : (
                items.map((dept) => (
                  <tr key={dept._id}>
                    <td>
                      <div className="cell-primary">{dept.name}</div>
                      <div className="cell-secondary">{dept.description || 'No description'}</div>
                    </td>
                    <td><span className="mono badge-code">{dept.code}</span></td>
                    <td>{dept.headOfDepartment || '-'}</td>
                    <td><span className={`badge badge-${dept.status === 'Active' ? 'active' : 'inactive'}`}>{dept.status}</span></td>
                    <td>{formatDate(dept.createdAt)}</td>
                    <td className="td-actions">
                      <button className="icon-btn" onClick={() => openEdit(dept)} title="Edit"><HiOutlinePencil /></button>
                      <button className="icon-btn danger" onClick={() => handleDelete(dept)} title="Delete"><HiOutlineTrash /></button>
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
          title={editing ? 'Edit Department' : 'Add New Department'}
          subtitle={editing ? 'Update department details.' : 'Create a new academic department.'}
          onClose={() => setModalOpen(false)}
          width="640px"
        >
          <form onSubmit={handleSubmit} className="form">
            <div className="form-grid">
              <div className="form-group">
                <label>Department Name *</label>
                <input name="name" value={form.name} onChange={handleChange} placeholder="e.g. Computer Science" required />
              </div>
              <div className="form-group">
                <label>Department Code *</label>
                <input name="code" value={form.code} onChange={handleChange} placeholder="e.g. CSE" required />
              </div>
              <div className="form-group">
                <label>Head of Department</label>
                <input name="headOfDepartment" value={form.headOfDepartment} onChange={handleChange} placeholder="e.g. Dr. Jane Smith" />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select name="status" value={form.status} onChange={handleChange}>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
              <div className="form-group form-group-full">
                <label>Description</label>
                <textarea name="description" value={form.description} onChange={handleChange} placeholder="Brief description of the department..." rows={3} />
              </div>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : editing ? 'Update Department' : 'Create Department'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
