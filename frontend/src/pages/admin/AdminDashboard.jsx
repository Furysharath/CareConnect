import { useCallback, useEffect, useMemo, useState } from 'react'
import { Activity, Users, UserCog, Stethoscope, Plus, Search, RefreshCw, ShieldCheck, UserCheck, UserX, LogOut, HeartPulse, Link2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'

const blankAccount = { username: '', password: '', fullName: '', email: '' }

function AdminDashboard() {
  const navigate = useNavigate()
  const [summary, setSummary] = useState(null)
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('ALL')
  const [modal, setModal] = useState('')
  const [form, setForm] = useState(blankAccount)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [dashboardResponse, usersResponse] = await Promise.all([
        api.get('/admin/dashboard'), api.get('/admin/users')
      ])
      setSummary(dashboardResponse.data)
      setUsers(Array.isArray(usersResponse.data) ? usersResponse.data : [])
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load administrator data. Please sign in with an Admin account.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { const timer = window.setTimeout(load, 0); return () => window.clearTimeout(timer) }, [load])

  const filtered = useMemo(() => users.filter(user => {
    const matchesRole = role === 'ALL' || user.role === role
    const text = `${user.username || ''} ${user.fullName || ''} ${user.email || ''}`.toLowerCase()
    return matchesRole && text.includes(query.toLowerCase())
  }), [users, role, query])

  const createAccount = async event => {
    event.preventDefault()
    setSaving(true); setError(''); setNotice('')
    try {
      await api.post(`/admin/${modal === 'VHO' ? 'vhos' : 'doctors'}`, form)
      setNotice(`${modal === 'VHO' ? 'VHO' : 'Doctor'} account created successfully.`)
      setForm(blankAccount); setModal(''); await load()
    } catch (err) {
      const message = err.response?.data?.message || err.response?.data
      setError(typeof message === 'string' ? message : 'Unable to create account.')
    } finally { setSaving(false) }
  }

  const toggleStatus = async user => {
    setError(''); setNotice('')
    try {
      await api.patch(`/admin/users/${user.id}/status`, { enabled: !user.enabled })
      setNotice(`${user.username} account ${user.enabled ? 'deactivated' : 'activated'}.`)
      await load()
    } catch (err) {
      const message = err.response?.data?.message || err.response?.data
      setError(typeof message === 'string' ? message : 'Unable to update account status.')
    }
  }

  const logout = () => { localStorage.clear(); navigate('/login', { replace: true }) }
  const cards = [
    { label: 'Total Accounts', value: summary?.totalUsers ?? 0, icon: Users },
    { label: 'Active Accounts', value: summary?.activeUsers ?? 0, icon: UserCheck },
    { label: 'Doctors', value: summary?.doctors ?? 0, icon: Stethoscope },
    { label: 'VHOs', value: summary?.vhos ?? 0, icon: UserCog },
    { label: 'Patients', value: summary?.patients ?? 0, icon: HeartPulse },
    { label: 'Inactive', value: summary?.inactiveUsers ?? 0, icon: UserX }
  ]

  return <div className="cc-admin-page min-vh-100 bg-light">
    <header className="cc-admin-header navbar navbar-expand bg-white border-bottom sticky-top px-3 px-lg-4 py-3">
      <div className="d-flex align-items-center gap-3">
        <span className="cc-admin-logo"><HeartPulse size={24}/></span>
        <div><div className="fw-bold fs-5">CareConnect</div><div className="small text-secondary">Administrator workspace</div></div>
      </div>
      <div className="ms-auto d-flex align-items-center gap-2 gap-sm-3">
        <span className="badge rounded-pill text-bg-light border d-none d-sm-inline-flex align-items-center gap-1"><ShieldCheck size={14}/> Admin</span>
        <button className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2" onClick={logout}><LogOut size={16}/> <span className="d-none d-sm-inline">Sign out</span></button>
      </div>
    </header>
    <main className="container-fluid px-3 px-lg-4 py-4 py-lg-5">
      <div className="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3 mb-4">
        <div><div className="text-uppercase small fw-bold text-teal mb-2">System overview</div><h1 className="h2 fw-bold mb-1">Admin Dashboard</h1><p className="text-secondary mb-0">Manage accounts and monitor CareConnect users.</p></div>
        <div className="d-flex flex-wrap gap-2">
          <button className="btn btn-outline-primary d-flex align-items-center gap-2" onClick={() => navigate('/admin/blockchain')}><Link2 size={16}/> Blockchain Ledger</button>
          <button className="btn btn-outline-primary d-flex align-items-center gap-2" onClick={load} disabled={loading}><RefreshCw size={16} className={loading ? 'cc-spin' : ''}/> Refresh</button>
          <button className="btn btn-primary d-flex align-items-center gap-2" onClick={() => setModal('VHO')}><Plus size={17}/> Create VHO</button>
          <button className="btn btn-primary d-flex align-items-center gap-2" onClick={() => setModal('DOCTOR')}><Plus size={17}/> Create Doctor</button>
        </div>
      </div>
      {error && <div className="alert alert-danger alert-dismissible" role="alert">{error}<button className="btn-close" onClick={() => setError('')} aria-label="Dismiss"/></div>}
      {notice && <div className="alert alert-success alert-dismissible" role="status">{notice}<button className="btn-close" onClick={() => setNotice('')} aria-label="Dismiss"/></div>}
      <div className="row g-3 g-xl-4 mb-4">
        {cards.map(({label,value,icon:Icon}) => <div className="col-6 col-md-4 col-xl-2" key={label}><div className="card cc-stat-card h-100"><div className="card-body"><div className="d-flex align-items-center justify-content-between gap-2"><span className="small text-secondary fw-medium">{label}</span><span className="cc-stat-icon"><Icon size={18}/></span></div><div className="display-6 fw-bold mt-3 mb-0">{loading ? '—' : value}</div></div></div></div>)}
      </div>
      <section className="card cc-admin-table-card">
        <div className="card-header bg-white border-0 p-3 p-lg-4"><div className="d-flex flex-column flex-lg-row gap-3 align-items-lg-center justify-content-between"><div><h2 className="h5 fw-bold mb-1">User accounts</h2><p className="small text-secondary mb-0">{filtered.length} account{filtered.length === 1 ? '' : 's'} shown</p></div><div className="d-flex flex-column flex-sm-row gap-2">
          <div className="input-group"><span className="input-group-text bg-white"><Search size={16}/></span><input className="form-control" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search users..."/></div>
          <select className="form-select" value={role} onChange={e => setRole(e.target.value)} aria-label="Filter role"><option value="ALL">All roles</option>{['ADMIN','DOCTOR','VHO','SPECIALIST','PATIENT'].map(item => <option key={item}>{item}</option>)}</select>
        </div></div></div>
        <div className="table-responsive"><table className="table table-hover align-middle mb-0"><thead className="table-light"><tr><th className="ps-3 ps-lg-4">User</th><th>Role</th><th>Status</th><th className="text-end pe-3 pe-lg-4">Action</th></tr></thead><tbody>
          {loading ? <tr><td colSpan="4" className="text-center py-5 text-secondary"><span className="spinner-border spinner-border-sm me-2"/>Loading accounts...</td></tr> : filtered.length === 0 ? <tr><td colSpan="4" className="text-center py-5 text-secondary">No accounts match your search.</td></tr> : filtered.map(user => <tr key={user.id}><td className="ps-3 ps-lg-4"><div className="fw-semibold">{user.fullName || user.username}</div><div className="small text-secondary">@{user.username} · {user.email}</div></td><td><span className="badge text-bg-light border">{user.role}</span></td><td><span className={`badge rounded-pill ${user.enabled ? 'text-bg-success' : 'text-bg-secondary'}`}>{user.enabled ? 'Active' : 'Inactive'}</span></td><td className="text-end pe-3 pe-lg-4"><button className={`btn btn-sm ${user.enabled ? 'btn-outline-danger' : 'btn-outline-success'}`} disabled={String(user.username) === localStorage.getItem('username') && user.enabled} onClick={() => toggleStatus(user)}>{user.enabled ? 'Deactivate' : 'Activate'}</button></td></tr>)}
        </tbody></table></div>
      </section>
      <div className="text-secondary small mt-3 d-flex align-items-center gap-2"><Activity size={15}/> Account creation is limited to administrator access.</div>
    </main>
    {modal && <div className="cc-modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setModal('') }}><section className="modal-dialog modal-dialog-centered cc-create-dialog" role="dialog" aria-modal="true" aria-labelledby="create-title"><div className="modal-content"><div className="modal-header"><div><h2 className="modal-title h5 fw-bold" id="create-title">Create {modal === 'VHO' ? 'VHO' : 'Doctor'} account</h2><p className="small text-secondary mb-0">Credentials are used to sign in to CareConnect.</p></div><button className="btn-close" onClick={() => setModal('')} aria-label="Close"/></div><form onSubmit={createAccount}><div className="modal-body"><div className="mb-3"><label className="form-label">Full name</label><input className="form-control" value={form.fullName} onChange={e => setForm({...form,fullName:e.target.value})} required/></div><div className="mb-3"><label className="form-label">Username</label><input className="form-control" value={form.username} onChange={e => setForm({...form,username:e.target.value})} autoComplete="off" required/></div><div className="mb-3"><label className="form-label">Email</label><input className="form-control" type="email" value={form.email} onChange={e => setForm({...form,email:e.target.value})} required/></div><div className="mb-1"><label className="form-label">Temporary password</label><input className="form-control" type="password" minLength="8" value={form.password} onChange={e => setForm({...form,password:e.target.value})} autoComplete="new-password" required/><div className="form-text">At least 8 characters.</div></div></div><div className="modal-footer"><button type="button" className="btn btn-light" onClick={() => setModal('')}>Cancel</button><button className="btn btn-primary" disabled={saving}>{saving ? 'Creating...' : 'Create account'}</button></div></form></div></section></div>}
  </div>
}
export default AdminDashboard
