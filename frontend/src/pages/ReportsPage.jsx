import { useEffect, useState } from 'react';
import { HiOutlinePrinter, HiOutlineRefresh } from 'react-icons/hi';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import api from '../api/client';
import { formatCurrency } from '../utils/format';

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

export default function ReportsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/reports/overview');
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Failed to load reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) {
    return <div className="page-loading"><div className="loader-ring" /><p>Loading reports...</p></div>;
  }
  if (error) {
    return (
      <div className="card"><div className="error-state"><p>{error}</p><button className="btn btn-primary" onClick={load}>Retry</button></div></div>
    );
  }

  const totals = data?.totals || {};
  const feeData = (data?.feesByStatus || []).map((f) => ({ name: f._id || 'Unknown', value: f.count, amount: f.amount, paid: f.paid }));
  const attendanceData = (data?.attendanceByStatus || []).map((a) => ({ name: a._id || 'Unknown', value: a.count }));
  const examData = (data?.examsByStatus || []).map((e) => ({ name: e._id || 'Unknown', value: e.count }));
  const deptSummary = data?.departmentSummary || [];

  const handlePrint = () => window.print();

  return (
    <div className="page reports-page">
      <div className="page-header">
        <div>
          <p className="reports-note">Generated on {new Date().toLocaleString()}</p>
        </div>
        <div className="page-header-actions">
          <button className="btn btn-secondary" onClick={load}><HiOutlineRefresh /> Refresh</button>
          <button className="btn btn-primary" onClick={handlePrint}><HiOutlinePrinter /> Print Report</button>
        </div>
      </div>

      <div className="report-summary-grid">
        <div className="report-summary-card">
          <span className="report-summary-label">Total Students</span>
          <span className="report-summary-value">{totals.students ?? 0}</span>
        </div>
        <div className="report-summary-card">
          <span className="report-summary-label">Total Faculty</span>
          <span className="report-summary-value">{totals.faculty ?? 0}</span>
        </div>
        <div className="report-summary-card">
          <span className="report-summary-label">Departments</span>
          <span className="report-summary-value">{totals.departments ?? 0}</span>
        </div>
        <div className="report-summary-card">
          <span className="report-summary-label">Fees Collected</span>
          <span className="report-summary-value green">{formatCurrency(totals.feesCollected || 0)}</span>
        </div>
        <div className="report-summary-card">
          <span className="report-summary-label">Fees Outstanding</span>
          <span className="report-summary-value amber">{formatCurrency(totals.feesOutstanding || 0)}</span>
        </div>
      </div>

      <div className="charts-grid">
        <div className="card chart-card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Fee Status Breakdown</h3>
              <p className="card-subtitle">Number of fee records by status</p>
            </div>
          </div>
          <div className="chart-wrap chart-wrap-pie">
            {feeData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={feeData} dataKey="value" nameKey="name" innerRadius={65} outerRadius={100} paddingAngle={3} label>
                    {feeData.map((entry, index) => <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : <div className="chart-empty">No fee data available.</div>}
          </div>
        </div>

        <div className="card chart-card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Attendance Distribution</h3>
              <p className="card-subtitle">Overall attendance records by status</p>
            </div>
          </div>
          <div className="chart-wrap chart-wrap-pie">
            {attendanceData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={attendanceData} dataKey="value" nameKey="name" innerRadius={65} outerRadius={100} paddingAngle={3} label>
                    {attendanceData.map((entry, index) => <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : <div className="chart-empty">No attendance data available.</div>}
          </div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="card chart-card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Department-wise Headcount</h3>
              <p className="card-subtitle">Students and faculty per department</p>
            </div>
          </div>
          <div className="chart-wrap">
            {deptSummary.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={deptSummary} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                  <XAxis dataKey="code" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="students" name="Students" fill="#2563eb" radius={[6,6,0,0]} />
                  <Bar dataKey="faculty" name="Faculty" fill="#93c5fd" radius={[6,6,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <div className="chart-empty">No department data available.</div>}
          </div>
        </div>

        <div className="card chart-card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Exam Results Summary</h3>
              <p className="card-subtitle">Pass vs fail across all exams</p>
            </div>
          </div>
          <div className="chart-wrap chart-wrap-pie">
            {examData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={examData} dataKey="value" nameKey="name" innerRadius={70} outerRadius={110} paddingAngle={4}>
                    {examData.map((entry, index) => (
                      <Cell key={entry.name} fill={entry.name === 'Pass' ? '#10b981' : entry.name === 'Fail' ? '#ef4444' : COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : <div className="chart-empty">No exam data available.</div>}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Department Summary</h3>
            <p className="card-subtitle">Headcount and status by department</p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Department</th>
                <th>Code</th>
                <th>Students</th>
                <th>Faculty</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {deptSummary.length === 0 ? (
                <tr><td colSpan="5" className="table-empty">No departments available.</td></tr>
              ) : (
                deptSummary.map((d) => (
                  <tr key={d._id}>
                    <td className="cell-primary">{d.name}</td>
                    <td><span className="mono badge-code">{d.code}</span></td>
                    <td>{d.students}</td>
                    <td>{d.faculty}</td>
                    <td><span className={`badge badge-${(d.status || '').toLowerCase()}`}>{d.status}</span></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
