import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  HiOutlineViewGrid,
  HiOutlineAcademicCap,
  HiOutlineUserGroup,
  HiOutlineOfficeBuilding,
  HiOutlineClipboardCheck,
  HiOutlineCurrencyDollar,
  HiOutlineDocumentReport,
  HiOutlineCalendar,
  HiOutlineChartBar,
  HiOutlineLogout,
  HiOutlineMenu,
  HiOutlineX,
  HiOutlineBell,
  HiOutlineSearch
} from 'react-icons/hi';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: HiOutlineViewGrid },
  { to: '/students', label: 'Students', icon: HiOutlineAcademicCap },
  { to: '/faculty', label: 'Faculty', icon: HiOutlineUserGroup },
  { to: '/departments', label: 'Departments', icon: HiOutlineOfficeBuilding },
  { to: '/attendance', label: 'Attendance', icon: HiOutlineClipboardCheck },
  { to: '/fees', label: 'Fees', icon: HiOutlineCurrencyDollar },
  { to: '/exams', label: 'Exams & Results', icon: HiOutlineDocumentReport },
  { to: '/timetable', label: 'Timetable', icon: HiOutlineCalendar },
  { to: '/reports', label: 'Reports', icon: HiOutlineChartBar }
];

const pageTitles = {
  '/dashboard': { title: 'Dashboard', subtitle: 'Welcome back! Here is what is happening today.' },
  '/students': { title: 'Student Management', subtitle: 'Manage student records, enrollment and profiles.' },
  '/faculty': { title: 'Faculty Management', subtitle: 'Manage faculty members and their assignments.' },
  '/departments': { title: 'Departments', subtitle: 'Organize and manage academic departments.' },
  '/attendance': { title: 'Attendance Management', subtitle: 'Track and manage student attendance records.' },
  '/fees': { title: 'Fees Management', subtitle: 'Monitor fee collection, dues and payments.' },
  '/exams': { title: 'Examinations & Results', subtitle: 'Record exam results and track performance.' },
  '/timetable': { title: 'Timetable Management', subtitle: 'Plan and manage class schedules.' },
  '/reports': { title: 'Reports', subtitle: 'Overview and insights across the institution.' }
};

export default function Layout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const meta = pageTitles[location.pathname] || { title: 'College Portal', subtitle: 'Manage your institution.' };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const initials = (user?.name || 'A')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">
            <HiOutlineAcademicCap />
          </div>
          <div className="brand-text">
            <span className="brand-name">EduAdmin</span>
            <span className="brand-tag">College Portal</span>
          </div>
          <button className="sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="Close menu">
            <HiOutlineX />
          </button>
        </div>

        <nav className="sidebar-nav">
          <p className="nav-section-label">MAIN MENU</p>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                <span className="nav-icon"><Icon /></span>
                <span className="nav-label">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="avatar">{initials}</div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">{user?.name || 'Admin'}</span>
              <span className="sidebar-user-role">Administrator</span>
            </div>
          </div>
          <button className="logout-btn" onClick={handleLogout}>
            <HiOutlineLogout />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      <div className="main-wrap">
        <header className="topbar">
          <div className="topbar-left">
            <button className="mobile-menu-btn" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
              <HiOutlineMenu />
            </button>
            <div>
              <h1 className="page-title">{meta.title}</h1>
              <p className="page-subtitle">{meta.subtitle}</p>
            </div>
          </div>
          <div className="topbar-right">
            <div className="topbar-date">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
            <div className="topbar-icon-btn" title="Notifications">
              <HiOutlineBell />
              <span className="notif-dot" />
            </div>
            <div className="topbar-avatar" title={user?.email}>
              {initials}
            </div>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
