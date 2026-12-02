
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CalendarDays, Search, RefreshCw, Clock, CheckCircle, XCircle, AlertCircle, Filter, CalendarCheck
} from 'lucide-react'
import api from '../../services/api'
import VHONav from '../../components/VHONav'

function VHOAppointments() {
  const username = localStorage.getItem('username') || 'VHO'

  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')


  const fetchAppointments = useCallback(async () => {
    try {
      const response = await api.get('/vho/appointments')
      setAppointments(Array.isArray(response.data) ? response.data : [])
      setError('')
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load appointments.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchAppointments()
    }, 0)

    return () => window.clearTimeout(timer)
  }, [fetchAppointments])

  const filteredAppointments = useMemo(() => {
    return appointments.filter(item => {
      const searchText = search.toLowerCase()

      const matchesSearch =
        String(item.appointmentId || '').includes(searchText) ||
        (item.patientName || '').toLowerCase().includes(searchText) ||
        (item.patientUsername || '').toLowerCase().includes(searchText) ||
        (item.doctorName || '').toLowerCase().includes(searchText) ||
        (item.doctorUsername || '').toLowerCase().includes(searchText)

      const matchesStatus =
        statusFilter === 'ALL' ||
        String(item.status || '').toUpperCase() === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [appointments, search, statusFilter])

  const countStatus = status =>
    appointments.filter(
      item => String(item.status || '').toUpperCase() === status
    ).length

  const formatDate = date => {
    if (!date) return '—'
    const parsedDate = new Date(date)
    return Number.isNaN(parsedDate.getTime())
      ? '—'
      : parsedDate.toLocaleDateString()
  }

  const formatTime = date => {
    if (!date) return '—'
    const parsedDate = new Date(date)
    return Number.isNaN(parsedDate.getTime())
      ? '—'
      : parsedDate.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit'
        })
  }

  const getStatusStyle = status => {
    switch (String(status || '').toUpperCase()) {
      case 'CONFIRMED':
        return { style: 'bg-blue-50 text-blue-700', icon: CheckCircle, label: 'Confirmed' }
      case 'COMPLETED':
        return { style: 'bg-emerald-50 text-emerald-700', icon: CheckCircle, label: 'Completed' }
      case 'CANCELLED':
        return { style: 'bg-red-50 text-red-700', icon: XCircle, label: 'Cancelled' }
      case 'BOOKED':
        return { style: 'bg-amber-50 text-amber-700', icon: Clock, label: 'Booked' }
      default:
        return { style: 'bg-slate-100 text-slate-600', icon: AlertCircle, label: status || 'Unknown' }
    }
  }


  return (
    <div className="min-h-screen bg-slate-50 flex">
      <VHONav />

      <main className="flex-1 min-w-0">
        <header className="bg-white border-b border-slate-200 px-6 md:px-8 py-5 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Appointments</h1>
            <p className="text-sm text-slate-500">Village Health Officer workspace</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center font-bold">
              {username.charAt(0).toUpperCase()}
            </div>
            <div className="hidden sm:block">
              <p className="text-sm font-semibold text-slate-800">{username}</p>
              <p className="text-xs text-slate-500">Village Health Officer</p>
            </div>
          </div>
        </header>

        <div className="p-5 md:p-8 space-y-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-teal-600">
                VHO Management
              </p>
              <h2 className="mt-1 text-3xl font-bold text-slate-900">Appointments</h2>
              <p className="mt-2 text-sm text-slate-500">
                View and monitor appointments across all registered patients.
              </p>
            </div>

            <button
              onClick={() => { setLoading(true); fetchAppointments() }}
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Total Appointments" value={appointments.length} icon={CalendarCheck} color="teal" />
            <StatCard title="Booked" value={countStatus('BOOKED')} icon={Clock} color="amber" />
            <StatCard title="Confirmed" value={countStatus('CONFIRMED')} icon={CheckCircle} color="blue" />
            <StatCard title="Completed" value={countStatus('COMPLETED')} icon={CheckCircle} color="emerald" />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 text-slate-400" size={18} />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search by patient, doctor or appointment ID..."
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
              </div>

              <div className="flex items-center gap-2">
                <Filter size={17} className="text-slate-400" />
                <select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-500"
                >
                  <option value="ALL">All statuses</option>
                  <option value="BOOKED">Booked</option>
                  <option value="CONFIRMED">Confirmed</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h3 className="font-bold text-slate-900">Appointment Records</h3>
                <p className="mt-1 text-xs text-slate-500">
                  {filteredAppointments.length} records displayed
                </p>
              </div>
              <CalendarDays className="text-teal-600" size={22} />
            </div>

            {loading ? (
              <div className="p-12 text-center text-sm text-slate-500">Loading appointments...</div>
            ) : filteredAppointments.length === 0 ? (
              <div className="p-12 text-center">
                <CalendarDays className="mx-auto mb-3 text-slate-300" size={35} />
                <p className="font-semibold text-slate-700">No appointments found</p>
                <p className="mt-1 text-sm text-slate-500">
                  Try changing your search or filters.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1150px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4">Appointment ID</th>
                      <th className="px-5 py-4">Patient</th>
                      <th className="px-5 py-4">Doctor</th>
                      <th className="px-5 py-4">Date</th>
                      <th className="px-5 py-4">Time</th>
                      <th className="px-5 py-4">Reason</th>
                      <th className="px-5 py-4">Status</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredAppointments.map(item => {
                      const status = getStatusStyle(item.status)
                      const StatusIcon = status.icon

                      return (
                        <tr key={item.appointmentId} className="align-top hover:bg-slate-50">
                          <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-700">
                            #{item.appointmentId}
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-semibold text-slate-800">{item.patientName || '—'}</p>
                            <p className="mt-1 text-xs text-slate-500">{item.patientUsername || '—'}</p>
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-semibold text-slate-800">{item.doctorName || '—'}</p>
                            <p className="mt-1 text-xs text-slate-500">{item.doctorUsername || '—'}</p>
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                            {formatDate(item.appointmentDateTime)}
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                            {formatTime(item.appointmentDateTime)}
                          </td>
                          <td className="max-w-56 px-5 py-4 text-slate-600">
                            {item.reason || '—'}
                          </td>
                          <td className="px-5 py-4">
                            <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${status.style}`}>
                              <StatusIcon size={13} />
                              {status.label}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

function StatCard({ title, value, icon: Icon, color }) {
  const styles = {
    teal: 'bg-teal-50 text-teal-600',
    amber: 'bg-amber-50 text-amber-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    blue: 'bg-blue-50 text-blue-600'
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`rounded-xl p-2.5 ${styles[color]}`}>
          <Icon size={19} />
        </div>
      </div>
      <p className="mt-4 text-3xl font-bold text-slate-900">{value}</p>
    </div>
  )
}

export default VHOAppointments
