import { useCallback, useEffect, useState } from 'react'
import { CalendarDays, CheckCircle, Clock, XCircle, RefreshCw, UserRound } from 'lucide-react'
import api from '../../services/api'
import DoctorLayout from '../../components/doctor/DoctorLayout'

function DoctorDashboard() {
  const [dashboard, setDashboard] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchDashboard = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [dashboardResponse, profileResponse] = await Promise.all([
        api.get('/doctors/dashboard'),
        api.get('/doctors/profile')
      ])
      setDashboard(dashboardResponse.data)
      setProfile(profileResponse.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load doctor dashboard.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(fetchDashboard, 0)
    return () => window.clearTimeout(timer)
  }, [fetchDashboard])

  const stats = [
    { title: 'Total Appointments', value: dashboard?.totalAppointments, icon: CalendarDays, color: 'text-blue-600 bg-blue-50' },
    { title: 'Booked', value: dashboard?.bookedAppointments, icon: Clock, color: 'text-amber-600 bg-amber-50' },
    { title: 'Confirmed', value: dashboard?.confirmedAppointments, icon: CheckCircle, color: 'text-teal-600 bg-teal-50' },
    { title: 'Completed', value: dashboard?.completedAppointments, icon: CheckCircle, color: 'text-green-600 bg-green-50' },
    { title: 'Cancelled', value: dashboard?.cancelledAppointments, icon: XCircle, color: 'text-red-600 bg-red-50' }
  ]

  const appointments = dashboard?.todayAppointments || []

  return (
    <DoctorLayout title="Doctor Dashboard" subtitle="Overview and appointment activity">
        <main className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">
          <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-teal-700">Overview</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Welcome, Dr. {profile?.user?.fullName || 'Doctor'}
            </h2>
              <p className="mt-2 text-sm text-slate-500">Here's your appointment overview.</p>
            </div>
            <button
              onClick={fetchDashboard}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:border-teal-500 hover:text-teal-700 disabled:opacity-50"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>

          {error && (
            <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
          )}

          <section className="mb-7 flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
              <UserRound size={28} />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-slate-900">{profile?.user?.fullName || 'Doctor'}</h3>
              <p className="mt-0.5 text-sm text-teal-700">{profile?.specialization || 'Specialization not set'}</p>
            </div>
            <div className="border-t border-slate-100 pt-3 text-sm text-slate-500 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
              <p>{profile?.qualification || 'Qualification not set'}</p>
              <p className="mt-1">{profile?.hospitalName || 'Hospital not set'}</p>
            </div>
          </section>

          <section className="mb-7">
            <div className="mb-4">
              <h3 className="text-base font-semibold text-slate-900">Appointment Summary</h3>
              <p className="mt-1 text-sm text-slate-500">A snapshot of your appointment activity.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              {stats.map(stat => {
                const Icon = stat.icon
                return (
                  <article key={stat.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-medium text-slate-500">{stat.title}</p>
                      <span className={`rounded-xl p-2.5 ${stat.color}`}><Icon size={19} /></span>
                    </div>
                    <p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
                      {loading ? '—' : stat.value ?? 0}
                    </p>
                  </article>
                )
              })}
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-6">
              <div>
                <h3 className="font-semibold text-slate-900">Today's Appointments</h3>
                <p className="mt-1 text-sm text-slate-500">Your scheduled appointments for today.</p>
              </div>
              <span className="rounded-xl bg-teal-50 p-2.5 text-teal-700"><CalendarDays size={20} /></span>
            </div>
            {loading ? (
              <p className="px-6 py-10 text-center text-sm text-slate-500">Loading appointments...</p>
            ) : appointments.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3 font-semibold sm:px-6">Patient</th>
                      <th className="px-5 py-3 font-semibold">Time</th>
                      <th className="px-5 py-3 font-semibold">Reason</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map(item => (
                      <tr key={item.appointmentId} className="border-t border-slate-100">
                        <td className="px-5 py-4 font-medium text-slate-800 sm:px-6">{item.patientName || item.patientUsername}</td>
                        <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                          {new Date(item.appointmentDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="px-5 py-4 text-slate-600">{item.reason || 'General consultation'}</td>
                        <td className="px-5 py-4">
                          <span className="inline-flex rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">{item.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="px-6 py-12 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <CalendarDays size={25} />
                </div>
                <p className="font-medium text-slate-700">No appointments scheduled for today.</p>
                <p className="mt-1 text-sm text-slate-400">Your appointments will appear here.</p>
              </div>
            )}
          </section>
        </main>
    </DoctorLayout>
  )
}

export default DoctorDashboard
