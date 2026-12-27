import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { HiOutlinePlus, HiOutlineSearch, HiOutlinePencil, HiOutlineTrash, HiOutlineClock } from 'react-icons/hi';
import api from '../api/client';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const emptyForm = {
  department: '', course: '', semester: '1', dayOfWeek: 'Monday', startTime: '09:00', endTime: '10:00',
  subject: '', faculty: '', room: '', type: 'Lecture'
};

export default function TimetablePage() {
  const [items, setItems] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterDay, setFilterDay] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/timetables', { params: { search, department: filterDept || undefined, dayOfWeek: filterDay || undefined } });
      setItems(res.data);
    } catch (err) {
      toast.error(err.message || 'Failed to load timetable.');
    } finally {
      setLoading(false);
    }
  };

  const loadRefs = async () => {
    try {
      const [dRes, fRes] = await Promise.all([api.get('/departments'), api.get('/faculty')]);
      setDepartments(dRes.data);
      setFacultyList(fRes.data);
    } catch (e) { /* ignore */ }
  };

  useEffect(() => { loadRefs(); }, []);
  useEffect(() => { load(); }, []);
  useEffect(() => {
    const t = setTimeout(() => { load(); }, 350);
    return () => clearTimeout(t);
  }, [search, filterDept, filterDay]);

  const openAdd = () => { setEditing(null); setForm(emptyForm); setModalOpen(true); };
  const openEdit = (t) => {
    setEditing(t);
    setForm({
      department: t.department?._id || t.department || '',
      course: t.course || '',
      semester: String(t.semester || 1),
      dayOfWeek: t.dayOfWeek || 'Monday',
      startTime: t.startTime || '',
      endTime: t.endTime || '',
      subject: t.subject || '',
      faculty: t.faculty?._id || t.faculty || '',
      room: t.room || '',
      type: t.type || 'Lecture'
    });
    setModalOpen(true);
  };

  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, semester: Number(form.semester) };
      if (!payload.faculty) delete payload.faculty;
      if (editing) {
        await api.put(`/timetables/${editing._id}`, payload);
        toast.success('Timetable entry updated.');
      } else {
        await api.post('/timetables', payload);
        toast.success('Timetable entry created.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to save timetable entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (t) => {
    if (!window.confirm(`Delete timetable entry for "${t.subject}"?`)) return;
    try {
      await api.delete(`/timetables/${t._id}`);
      toast.success('Timetable entry deleted.');
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to delete timetable entry.');
    }
  };

  // group by day for a nicer view
  const grouped = DAYS.map((day) => ({ day, entries: items.filter((i) => i.dayOfWeek === day) })).filter((g) => g.entries.length > 0);
  const showGrouped = !search && !filterDept && !filterDay ? grouped : null;

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left">
          <div className="search-box">
            <HiOutlineSearch className="search-icon" />
            <input type="text" placeholder="Search subject, course, room..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="filter-select" value={filterDept} onChange={(e) => setFilterDept(e.target.value)}>
            <option value="">All Departments</option>
            {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
          </select>
          <select className="filter-select" value={filterDay} onChange={(e) => setFilterDay(e.target.value)}>
            <option value="">All Days</option>
            {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <div className="page-header-actions">
          <span className="count-pill">{items.length} slots</span>
          <button className="btn btn-primary" onClick={openAdd}><HiOutlinePlus /> Add Schedule</button>
        </div>
      </div>

      {showGrouped && showGrouped.length > 0 ? (
        <div className="timetable-groups">
          {showGrouped.map((group) => (
            <div className="card timetable-day-card" key={group.day}>
              <div className="card-header">
                <div>
                  <h3 className="card-title">{group.day}</h3>
                  <p className="card-subtitle">{group.entries.length} class{group.entries.length !== 1 ? 'es' : ''} scheduled</p>
                </div>
              </div>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Subject</th>
                      <th>Course / Sem</th>
                      <th>Department</th>
                      <th>Faculty</th>
                      <th>Room</th>
                      <th>Type</th>
                      <th className="th-actions">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.entries.map((t) => (
                      <tr key={t._id}>
                        <td>
                          <div className="time-cell"><HiOutlineClock /> {t.startTime} - {t.endTime}</div>
                        </td>
                        <td className="cell-primary">{t.subject}</td>
                        <td>{t.course} <span className="muted">(Sem {t.semester})</span></td>
                        <td>{t.department?.name || '-'}</td>
                        <td>{t.faculty ? `${t.faculty.firstName} ${t.faculty.lastName}` : <span className="muted">Unassigned</span>}</td>
                        <td><span className="mono">{t.room}</span></td>
                        <td><span className={`badge badge-type-${(t.type || '').toLowerCase()}`}>{t.type}</span></td>
                        <td className="td-actions">
                          <button className="icon-btn" onClick={() => openEdit(t)} title="Edit"><HiOutlinePencil /></button>
                          <button className="icon-btn danger" onClick={() => handleDelete(t)} title="Delete"><HiOutlineTrash /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Day</th>
                  <th>Time</th>
                  <th>Subject</th>
                  <th>Course / Sem</th>
                  <th>Department</th>
                  <th>Faculty</th>
                  <th>Room</th>
                  <th className="th-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="8" className="table-empty">Loading timetable...</td></tr>
                ) : items.length === 0 ? (
                  <tr><td colSpan="8"><EmptyState title="No timetable entries" description="Add a schedule entry to build the timetable." /></td></tr>
                ) : (
                  items.map((t) => (
                    <tr key={t._id}>
                      <td><span className="badge badge-day">{t.dayOfWeek}</span></td>
                      <td><div className="time-cell"><HiOutlineClock /> {t.startTime} - {t.endTime}</div></td>
                      <td className="cell-primary">{t.subject}</td>
                      <td>{t.course} <span className="muted">(Sem {t.semester})</span></td>
                      <td>{t.department?.name || '-'}</td>
                      <td>{t.faculty ? `${t.faculty.firstName} ${t.faculty.lastName}` : <span className="muted">Unassigned</span>}</td>
                      <td><span className="mono">{t.room}</span></td>
                      <td className="td-actions">
                        <button className="icon-btn" onClick={() => openEdit(t)} title="Edit"><HiOutlinePencil /></button>
                        <button className="icon-btn danger" onClick={() => handleDelete(t)} title="Delete"><HiOutlineTrash /></button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <Modal
          title={editing ? 'Edit Schedule' : 'Add Schedule Entry'}
          subtitle={editing ? 'Update timetable entry.' : 'Create a new class schedule entry.'}
          onClose={() => setModalOpen(false)}
          width="760px"
        >
          <form onSubmit={handleSubmit} className="form">
            <div className="form-grid">
              <div className="form-group">
                <label>Department *</label>
                <select name="department" value={form.department} onChange={handleChange} required>
                  <option value="">Select department</option>
                  {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Course *</label>
                <input name="course" value={form.course} onChange={handleChange} placeholder="e.g. B.Sc Computer Science" required />
              </div>
              <div className="form-group">
                <label>Semester *</label>
                <input name="semester" type="number" min="1" max="12" value={form.semester} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Day of Week *</label>
                <select name="dayOfWeek" value={form.dayOfWeek} onChange={handleChange}>
                  {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Start Time *</label>
                <input name="startTime" type="time" value={form.startTime} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>End Time *</label>
                <input name="endTime" type="time" value={form.endTime} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Subject *</label>
                <input name="subject" value={form.subject} onChange={handleChange} placeholder="e.g. Data Structures" required />
              </div>
              <div className="form-group">
                <label>Faculty (optional)</label>
                <select name="faculty" value={form.faculty} onChange={handleChange}>
                  <option value="">Unassigned</option>
                  {facultyList.map((f) => (
                    <option key={f._id} value={f._id}>{f.firstName} {f.lastName} ({f.department?.code || ''})</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Room *</label>
                <input name="room" value={form.room} onChange={handleChange} placeholder="e.g. CS-101" required />
              </div>
              <div className="form-group">
                <label>Type</label>
                <select name="type" value={form.type} onChange={handleChange}>
                  <option value="Lecture">Lecture</option>
                  <option value="Lab">Lab</option>
                  <option value="Tutorial">Tutorial</option>
                  <option value="Seminar">Seminar</option>
                </select>
              </div>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editing ? 'Update Schedule' : 'Add Schedule'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
