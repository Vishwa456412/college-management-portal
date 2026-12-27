import { useEffect, useState } from 'react';
import {
  HiOutlineAcademicCap,
  HiOutlineUserGroup,
  HiOutlineOfficeBuilding,
  HiOutlineCurrencyDollar,
  HiOutlineTrendingUp,
  HiOutlineClock
} from 'react-icons/hi';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import api from '../api/client';
import { formatCurrency, formatDate } from '../utils/format';

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard/stats');
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) {
    return (
      <div className="page-loading">
        <div className="loader-ring" />
        <p>Loading dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="error-state">
          <p>{error}</p>
          <button className="btn btn-primary" onClick={load}>Retry</button>
        </div>
      </div>
    );
  }

  const t = data?.totals || {};
  const stats = [
    { label: 'Total Students', value: t.students ?? 0, icon: HiOutlineAcademicCap, color: '#2563eb', bg: '#eff6ff', note: `${t.activeStudents ?? 0} active` },
    { label: 'Total Faculty', value: t.faculty ?? 0, icon: HiOutlineUserGroup, color: '#0ea5e9', bg: '#f0f9ff', note: 'Across all departments' },
    { label: 'Departments', value: t.departments ?? 0, icon: HiOutlineOfficeBuilding, color: '#8b5cf6', bg: '#f5f3ff', note: 'Academic departments' },
    { label: 'Fees Collected', value: formatCurrency(t.collectedFees || 0), icon: HiOutlineCurrencyDollar, color: '#10b981', bg: '#ecfdf5', note: `${formatCurrency(t.pendingFees || 0)} pending` }
  ];

  const attendanceData = Object.entries(data?.attendanceOverall || {}).map(([name, value]) => ({ name, value }));
  const hasAttendance = attendanceData.some((d) => d.value > 0);
  const deptData = data?.departmentStudentCounts || [];
  const monthlyFees = data?.monthlyFees || [];
  const passFail = [
    { name: 'Pass', value: data?.passFail?.Pass || 0 },
    { name: 'Fail', value: data?.passFail?.Fail || 0 }
  ];
  const hasPassFail = passFail.some((p) => p.value > 0);

  return (
    <div className="dashboard-page">
      <div className="stats-grid">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div className="stat-card" key={s.label}>
              <div className="stat-card-top">
                <div>
                  <p className="stat-label">{s.label}</p>
                  <h3 className="stat-value">{s.value}</h3>
                  <p className="stat-note"><HiOutlineTrendingUp className="stat-note-icon" /> {s.note}</p>
                </div>
                <div className="stat-icon" style={{ background: s.bg, color: s.color }}>
                  <Icon />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="charts-grid">
        <div className="card chart-card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Fee Collection Overview</h3>
              <p className="card-subtitle">Billed vs collected over the last 6 months</p>
            </div>
          </div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyFees} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(value) => formatCurrency(value)} />
                <Legend />
                <Bar dataKey="billed" name="Billed" fill="#bfdbfe" radius={[6, 6, 0, 0]} />
                <Bar dataKey="collected" name="Collected" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card chart-card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Attendance Overview</h3>
              <p className="card-subtitle">Overall attendance distribution</p>
            </div>
          </div>
          <div className="chart-wrap chart-wrap-pie">
            {hasAttendance ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={attendanceData} dataKey="value" nameKey="name" innerRadius={70} outerRadius={110} paddingAngle={3}>
                    {attendanceData.map((entry, index) => (
                      <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="chart-empty">No attendance data yet.</div>
            )}
          </div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="card chart-card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Students by Department</h3>
              <p className="card-subtitle">Enrollment distribution across departments</p>
            </div>
          </div>
          <div className="chart-wrap">
            {deptData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={deptData} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="count" name="Students" fill="#3b82f6" radius={[0, 6, 6, 0]} barSize={22} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="chart-empty">No department data yet.</div>
            )}
          </div>
        </div>

        <div className="card chart-card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Exam Performance</h3>
              <p className="card-subtitle">Overall pass vs fail ratio</p>
            </div>
          </div>
          <div className="chart-wrap chart-wrap-pie">
            {hasPassFail ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={passFail} dataKey="value" nameKey="name" innerRadius={65} outerRadius={100} paddingAngle={4}>
                    <Cell fill="#10b981" />
                    <Cell fill="#ef4444" />
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="chart-empty">No exam results yet.</div>
            )}
          </div>
        </div>
      </div>

      <div className="table-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Recently Added Students</h3>
              <p className="card-subtitle">Latest student enrollments</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>ID</th>
                  <th>Department</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {(data?.recentStudents || []).length === 0 ? (
                  <tr><td colSpan="4" className="table-empty">No students yet.</td></tr>
                ) : (
                  data.recentStudents.map((s) => (
                    <tr key={s._id}>
                      <td>
                        <div className="cell-primary">{s.firstName} {s.lastName}</div>
                        <div className="cell-secondary">{s.email}</div>
                      </td>
                      <td><span className="mono">{s.studentId}</span></td>
                      <td>{s.department?.name || '-'}</td>
                      <td><span className={`badge badge-${(s.status || 'active').toLowerCase()}`}>{s.status}</span></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Recent Fee Payments</h3>
              <p className="card-subtitle">Latest fee transactions</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Receipt</th>
                  <th>Student</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {(data?.recentFees || []).length === 0 ? (
                  <tr><td colSpan="4" className="table-empty">No fee records yet.</td></tr>
                ) : (
                  data.recentFees.map((f) => (
                    <tr key={f._id}>
                      <td><span className="mono">{f.receiptNo}</span></td>
                      <td>
                        <div className="cell-primary">{f.student ? `${f.student.firstName} ${f.student.lastName}` : '-'}</div>
                        <div className="cell-secondary">{formatDate(f.createdAt)}</div>
                      </td>
                      <td>{formatCurrency(f.amountPaid)} <span className="muted">/ {formatCurrency(f.amount)}</span></td>
                      <td><span className={`badge badge-${(f.status || '').toLowerCase()}`}>{f.status}</span></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
