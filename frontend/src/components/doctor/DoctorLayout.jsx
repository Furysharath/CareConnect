import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Stethoscope, LayoutDashboard, Users, UserCog, LogOut, Menu, X, UserRound } from 'lucide-react'

function DoctorLayout({ children, title = 'Doctor Workspace', subtitle = 'CareConnect' }) {
  const navigate = useNavigate(), location = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const navItems = [
    { label: 'Dashboard', path: '/doctor', icon: LayoutDashboard },
    { label: 'Patient Management', path: '/doctor/patients', icon: Users },
    { label: 'My Profile', path: '/doctor/profile', icon: UserCog }
  ]
  const logout = () => { localStorage.clear(); navigate('/login', { replace: true }) }
  const nav = (mobile = false) => <nav className="cc-sidebar-nav d-grid gap-2">{navItems.map(item => {
    const Icon = item.icon, active = location.pathname === item.path
    return <button key={item.path} onClick={() => { navigate(item.path); if (mobile) setMobileMenuOpen(false) }} aria-current={active ? 'page' : undefined} className={`cc-sidebar-link ${active ? 'active' : ''}`}><Icon size={19}/><span>{item.label}</span></button>
  })}</nav>
  const sidebar = <><div className="cc-sidebar-brand"><span className="cc-sidebar-brand-icon"><Stethoscope size={24}/></span><span>CareConnect</span></div><div className="cc-sidebar-section-label">Workspace</div>{nav()}<button onClick={logout} className="cc-sidebar-logout mt-auto"><LogOut size={18}/>Sign out</button></>
  return <div className="cc-doctor-shell min-vh-100">
    <aside className="cc-doctor-sidebar d-none d-md-flex flex-column">{sidebar}</aside>
    {mobileMenuOpen && <div className="cc-mobile-drawer d-md-none"><button className="cc-mobile-drawer-backdrop" onClick={() => setMobileMenuOpen(false)} aria-label="Close navigation"/><aside className="cc-mobile-drawer-panel"><div className="d-flex justify-content-between align-items-center mb-4"><div className="cc-sidebar-brand p-0"><span className="cc-sidebar-brand-icon"><Stethoscope size={22}/></span><span>CareConnect</span></div><button className="btn btn-light btn-sm" onClick={() => setMobileMenuOpen(false)} aria-label="Close"><X size={18}/></button></div>{nav(true)}<button onClick={logout} className="cc-sidebar-logout mt-auto"><LogOut size={18}/>Sign out</button></aside></div>}
    <div className="cc-doctor-main"><header className="cc-doctor-header navbar bg-white sticky-top px-3 px-lg-4 py-3"><div className="d-flex align-items-center gap-3"><button className="btn btn-outline-secondary btn-sm d-md-none" onClick={() => setMobileMenuOpen(true)} aria-label="Open navigation"><Menu size={19}/></button><div><div className="fw-semibold">{title}</div><div className="small text-secondary">{subtitle}</div></div></div><div className="d-none d-sm-flex align-items-center gap-2 text-secondary small"><UserRound size={17}/>Doctor Portal</div></header>{children}</div>
  </div>
}
export default DoctorLayout
