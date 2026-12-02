
import { useCallback, useEffect, useState } from 'react'
import {
  Users, ClipboardList, Activity, CalendarDays, Bell, Search, UserPlus, RefreshCw, X
} from 'lucide-react'
import api from '../../services/api'
import VHONav from '../../components/VHONav'

function VHODashboard() {
  const username = localStorage.getItem('username') || 'VHO'

  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showRegister, setShowRegister] = useState(false)
  const [registerLoading, setRegisterLoading] = useState(false)
  const [success, setSuccess] = useState('')

  const [form, setForm] = useState({
    username: '',
    password: '',
    fullName: '',
    email: '',
    dateOfBirth: '',
    gender: '',
    phone: '',
    address: '',
    bloodGroup: '',
    emergencyContact: ''
  })

  const fetchDashboard = useCallback(async () => {
    try {
      const response = await api.get('/vho/dashboard')
      setDashboard(response.data)
      setError('')
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load dashboard data.')
    } finally {
      setLoading(false)
    }
  }, [setError])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchDashboard()
    }, 0)

    return () => window.clearTimeout(timer)
  }, [fetchDashboard])


  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    setRegisterLoading(true)
    setError('')
    setSuccess('')

    try {
      const data = Object.fromEntries(
        Object.entries(form).filter(([, value]) => value !== '')
      )

      await api.post('/vho/patients', data)

      setSuccess('Patient registered successfully.')
      setForm({
        username: '',
        password: '',
        fullName: '',
        email: '',
        dateOfBirth: '',
        gender: '',
        phone: '',
        address: '',
        bloodGroup: '',
        emergencyContact: ''
      })

      setShowRegister(false)
      await fetchDashboard()
    } catch (err) {
      const message = err.response?.data?.error ||
        err.response?.data?.message ||
        'Unable to register patient.'
      setError(message)
    } finally {
      setRegisterLoading(false)
    }
  }

  const stats = [
    { title: 'Total Patients', value: dashboard?.totalPatients, icon: Users },
    { title: 'Health Screenings', value: dashboard?.totalScreenings, icon: ClipboardList },
    { title: 'Follow-up Required', value: dashboard?.screeningsRequiringFollowUp, icon: Activity },
    { title: 'Appointments', value: dashboard?.totalAppointments, icon: CalendarDays }
  ]

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <VHONav />

      <main className="flex-1 min-w-0">
        <header className="bg-white border-b border-slate-200 px-8 py-5 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-slate-900">VHO Dashboard</h1>
            <p className="text-sm text-slate-500">Village Health Officer workspace</p>
          </div>

          <div className="flex items-center gap-5">
            <Bell className="text-slate-400" size={21} />
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center font-bold">
                {username.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">{username}</p>
                <p className="text-xs text-slate-500">Village Health Officer</p>
              </div>
            </div>
          </div>
        </header>

        <div className="p-6 md:p-8">
          <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Welcome back, {username}!
              </h2>
              <p className="text-slate-500 mt-1">
                Here's an overview of your community healthcare activities.
              </p>
            </div>

            <button
              onClick={() => { setLoading(true); fetchDashboard() }}
              className="flex items-center gap-2 border bg-white border-slate-200 px-4 py-2 rounded-xl text-sm hover:border-teal-500"
            >
              <RefreshCw size={16} /> Refresh
            </button>
          </div>

          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-6">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-teal-50 text-teal-700 p-4 rounded-xl mb-6">
              {success}
            </div>
          )}

          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
            {stats.map((stat) => {
              const Icon = stat.icon
              return (
                <div
                  key={stat.title}
                  className="bg-white border border-slate-200 rounded-2xl p-5"
                >
                  <div className="flex justify-between items-center">
                    <p className="text-sm text-slate-500">{stat.title}</p>
                    <div className="bg-teal-50 text-teal-600 p-2 rounded-lg">
                      <Icon size={20} />
                    </div>
                  </div>
                  <p className="text-3xl font-bold text-slate-900 mt-4">
                    {loading ? '...' : stat.value ?? 0}
                  </p>
                </div>
              )
            })}
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6">
              <h3 className="font-bold text-slate-900 text-lg">Quick Actions</h3>
              <p className="text-sm text-slate-500 mt-1 mb-6">
                Common tasks for managing community healthcare.
              </p>

              <div className="grid sm:grid-cols-2 gap-4">
                <button
                  onClick={() => {
                    setError('')
                    setSuccess('')
                    setShowRegister(true)
                  }}
                  className="flex items-center gap-3 border border-slate-200 rounded-xl p-4 hover:border-teal-500 text-left"
                >
                  <UserPlus className="text-teal-600" />
                  <span className="font-medium text-slate-700">Register Patient</span>
                </button>

                <button className="flex items-center gap-3 border border-slate-200 rounded-xl p-4 hover:border-teal-500 text-left">
                  <ClipboardList className="text-teal-600" />
                  <span className="font-medium text-slate-700">New Screening</span>
                </button>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <h3 className="font-bold text-slate-900 text-lg">Patient Search</h3>
              <p className="text-sm text-slate-500 mt-1 mb-5">
                Find a patient in your community.
              </p>
              <div className="flex items-center border border-slate-200 rounded-xl px-3">
                <Search size={18} className="text-slate-400" />
                <input
                  placeholder="Search patients..."
                  className="w-full p-3 outline-none text-sm"
                />
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 mt-6">
            <h3 className="font-bold text-slate-900 text-lg mb-4">
              Recent Health Screenings
            </h3>

            {loading ? (
              <p className="text-slate-500">Loading screenings...</p>
            ) : dashboard?.recentScreenings?.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-slate-500 border-b">
                    <tr>
                      <th className="py-3">Patient</th>
                      <th>Blood Pressure</th>
                      <th>Glucose</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.recentScreenings.map((item) => (
                      <tr key={item.id} className="border-b last:border-0">
                        <td className="py-4 font-medium">{item.username}</td>
                        <td>
                          {item.systolicBloodPressure ?? '—'}/
                          {item.diastolicBloodPressure ?? '—'}
                        </td>
                        <td>{item.bloodGlucose ?? '—'}</td>
                        <td>{item.status}</td>
                        <td>{item.screeningDate || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-slate-500">No health screenings available.</p>
            )}
          </div>
        </div>
      </main>

      {showRegister && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Register Patient</h2>
                <p className="text-sm text-slate-500 mt-1">Enter the patient's details.</p>
              </div>
              <button
                onClick={() => setShowRegister(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                {[
                  ['fullName', 'Full Name', 'text', true],
                  ['username', 'Username', 'text', true],
                  ['email', 'Email', 'email', true],
                  ['password', 'Password (minimum 8 characters)', 'password', true],
                  ['dateOfBirth', 'Date of Birth', 'date', false],
                  ['phone', 'Phone Number', 'tel', false],
                  ['emergencyContact', 'Emergency Contact', 'tel', false]
                ].map(([name, label, type, required]) => (
                  <div key={name}>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      {label}
                    </label>
                    <input
                      name={name}
                      type={type}
                      value={form[name]}
                      onChange={handleChange}
                      required={required}
                      minLength={name === 'password' ? 8 : undefined}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                ))}

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Gender
                  </label>
                  <select
                    name="gender"
                    value={form.gender}
                    onChange={handleChange}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2.5"
                  >
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Blood Group
                  </label>
                  <select
                    name="bloodGroup"
                    value={form.bloodGroup}
                    onChange={handleChange}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2.5"
                  >
                    <option value="">Select blood group</option>
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(group => (
                      <option key={group} value={group}>{group}</option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Address
                  </label>
                  <textarea
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    rows="2"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowRegister(false)}
                  className="px-5 py-2.5 border border-slate-200 rounded-xl text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={registerLoading}
                  className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl disabled:opacity-60"
                >
                  {registerLoading ? 'Registering...' : 'Register Patient'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default VHODashboard
