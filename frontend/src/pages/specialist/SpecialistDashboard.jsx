import { useNavigate } from 'react-router-dom'
import { HeartPulse, LogOut, Stethoscope, ShieldAlert } from 'lucide-react'

export default function SpecialistDashboard() {
  const navigate = useNavigate()
  const logout = () => { localStorage.clear(); navigate('/login', { replace: true }) }
  return <main className="cc-specialist-page min-vh-100 bg-light d-flex align-items-center justify-content-center p-3"><section className="card border-0 shadow-sm cc-specialist-card"><div className="card-body p-4 p-md-5 text-center"><div className="cc-admin-logo mx-auto mb-3"><HeartPulse size={26}/></div><span className="badge text-bg-light border mb-3">Specialist workspace</span><h1 className="h3 fw-bold">CareConnect</h1><p className="text-secondary">Your specialist account is recognized. The specialist-specific clinical workspace is not available in this frontend build yet.</p><div className="alert alert-info text-start small"><Stethoscope size={17} className="me-2"/>Ask your project administrator to enable the specialist workflow before using this role.</div><button className="btn btn-outline-secondary" onClick={logout}><LogOut size={16} className="me-2"/>Sign out</button></div></section></main>
}
