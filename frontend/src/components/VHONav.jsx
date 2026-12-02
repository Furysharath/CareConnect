import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { HeartPulse, LayoutDashboard, Users, ClipboardList, CalendarDays, FileText, LogOut, Menu, X } from 'lucide-react'

const items = [
  { id: 'dashboard', label: 'Dashboard', path: '/vho', icon: LayoutDashboard },
  { id: 'patients', label: 'Patients', path: '/vho/patients', icon: Users },
  { id: 'screenings', label: 'Health Screenings', path: '/vho/screenings', icon: ClipboardList },
  { id: 'appointments', label: 'Appointments', path: '/vho/appointments', icon: CalendarDays },
  { id: 'records', label: 'Medical Records', path: '/vho/records', icon: FileText }
]

export default function VHONav() {
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const logout = () => { localStorage.clear(); navigate('/login', { replace: true }) }
  const navLinks = (mobile = false) => <nav className="cc-sidebar-nav d-grid gap-2">{items.map(item => {
    const Icon = item.icon, active = location.pathname === item.path
    return <button key={item.id} type="button" onClick={() => { navigate(item.path); if (mobile) setOpen(false) }} aria-current={active ? 'page' : undefined} className={`cc-sidebar-link ${active ? 'active' : ''}`}><Icon size={19}/><span>{item.label}</span></button>
  })}</nav>
  return <>
    <aside className="cc-vho-sidebar d-none d-md-flex flex-column">
      <div className="cc-sidebar-brand"><span className="cc-sidebar-brand-icon"><HeartPulse size={24}/></span><span>CareConnect</span></div>
      <div className="cc-sidebar-section-label">Workspace</div>{navLinks()}
      <button type="button" onClick={logout} className="cc-sidebar-logout mt-auto"><LogOut size={18}/>Sign out</button>
    </aside>
    <div className="cc-mobile-nav d-md-none"><button className="btn btn-outline-secondary btn-sm" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu size={19}/></button><span className="fw-bold">CareConnect</span><span className="small text-secondary">VHO</span></div>
    {open && <div className="cc-mobile-drawer d-md-none"><button className="cc-mobile-drawer-backdrop" onClick={() => setOpen(false)} aria-label="Close navigation"/><aside className="cc-mobile-drawer-panel"><div className="d-flex align-items-center justify-content-between mb-4"><div className="cc-sidebar-brand p-0"><span className="cc-sidebar-brand-icon"><HeartPulse size={22}/></span><span>CareConnect</span></div><button className="btn btn-light btn-sm" onClick={() => setOpen(false)} aria-label="Close"><X size={18}/></button></div><div className="cc-sidebar-section-label">Workspace</div>{navLinks(true)}<button type="button" onClick={logout} className="cc-sidebar-logout mt-auto"><LogOut size={18}/>Sign out</button></aside></div>}
  </>
}
