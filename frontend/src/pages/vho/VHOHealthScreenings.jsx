
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  HeartPulse, Users, Search, RefreshCw, Activity, AlertTriangle, CheckCircle, Clock, Filter
} from 'lucide-react'
import api from '../../services/api'
import VHONav from '../../components/VHONav'

function VHOHealthScreenings() {
  const username = localStorage.getItem('username') || 'VHO'

  const [screenings, setScreenings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')


  const fetchScreenings = useCallback(async () => {
    try {
      const response = await api.get('/vho/screenings')
      setScreenings(Array.isArray(response.data) ? response.data : [])
      setError('')
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load health screenings.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchScreenings()
    }, 0)

    return () => window.clearTimeout(timer)
  }, [fetchScreenings])

  const filteredScreenings = useMemo(() => {
    return screenings.filter(item => {
      const matchesSearch =
        (item.username || '').toLowerCase().includes(search.toLowerCase()) ||
        String(item.id || '').includes(search)

      const needsFollowUp = item.status === 'Follow-up may be needed'

      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'FOLLOW_UP' && needsFollowUp) ||
        (statusFilter === 'NORMAL' && !needsFollowUp)

      return matchesSearch && matchesStatus
    })
  }, [screenings, search, statusFilter])

  const followUps = screenings.filter(
    item => item.status === 'Follow-up may be needed'
  ).length

  const normal = screenings.length - followUps

  const patientCount = new Set(
    screenings.map(item => item.username)
  ).size

  const formatDate = date => {
    if (!date) return '—'
    return new Date(date).toLocaleString()
  }

  const getRiskFlags = flags => {
    if (!flags || flags.length === 0) {
      return ['No risk flags identified']
    }
    return flags
  }


  return (
    <div className="min-h-screen bg-slate-50 flex">
      <VHONav />

      <main className="flex-1 min-w-0">

        <header className="bg-white border-b border-slate-200 px-6 md:px-8 py-5 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Health Screenings
            </h1>
            <p className="text-sm text-slate-500">
              Village Health Officer workspace
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center font-bold">
              {username.charAt(0).toUpperCase()}
            </div>
            <div className="hidden sm:block">
              <p className="text-sm font-semibold text-slate-800">
                {username}
              </p>
              <p className="text-xs text-slate-500">
                Village Health Officer
              </p>
            </div>
          </div>
        </header>

        <div className="p-5 md:p-8 space-y-6">

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-teal-600">
                VHO Management
              </p>
              <h2 className="mt-1 text-3xl font-bold text-slate-900">
                Health Screenings
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Monitor screening records across all registered patients.
              </p>
            </div>

            <button
              onClick={() => { setLoading(true); fetchScreenings() }}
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
            <StatCard title="Total Screenings" value={screenings.length} icon={Activity} color="teal" />
            <StatCard title="Follow-up Required" value={followUps} icon={AlertTriangle} color="amber" />
            <StatCard title="No Flags Identified" value={normal} icon={CheckCircle} color="emerald" />
            <StatCard title="Patients Screened" value={patientCount} icon={Users} color="blue" />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 text-slate-400" size={18} />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search by patient username or screening ID..."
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
                  <option value="FOLLOW_UP">Follow-up needed</option>
                  <option value="NORMAL">No flags identified</option>
                </select>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h3 className="font-bold text-slate-900">
                  Screening Records
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {filteredScreenings.length} records displayed
                </p>
              </div>
              <HeartPulse className="text-teal-600" size={22} />
            </div>

            {loading ? (
              <div className="p-12 text-center text-sm text-slate-500">
                Loading screening records...
              </div>
            ) : filteredScreenings.length === 0 ? (
              <div className="p-12 text-center">
                <Activity className="mx-auto mb-3 text-slate-300" size={35} />
                <p className="font-semibold text-slate-700">
                  No screenings found
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Try changing your search or filters.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1250px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4">Screening ID</th>
                      <th className="px-5 py-4">Patient</th>
                      <th className="px-5 py-4">Date</th>
                      <th className="px-5 py-4">Age</th>
                      <th className="px-5 py-4">Blood Pressure</th>
                      <th className="px-5 py-4">Glucose</th>
                      <th className="px-5 py-4">Symptoms</th>
                      <th className="px-5 py-4">Risk Flags</th>
                      <th className="px-5 py-4">Status</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredScreenings.map(item => {
                      const needsFollowUp = item.status === 'Follow-up may be needed'

                      return (
                        <tr key={item.id} className="align-top hover:bg-slate-50">
                          <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-700">
                            #{item.id}
                          </td>
                          <td className="px-5 py-4 font-semibold text-slate-800">
                            {item.username || '—'}
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                            {formatDate(item.screeningDate)}
                          </td>
                          <td className="px-5 py-4 text-slate-600">
                            {item.age ?? '—'}
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                            {item.systolicBloodPressure != null && item.diastolicBloodPressure != null
                              ? `${item.systolicBloodPressure}/${item.diastolicBloodPressure} mmHg`
                              : '—'}
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                            {item.bloodGlucose != null
                              ? `${item.bloodGlucose} mg/dL (${item.glucoseMeasurementType || '—'})`
                              : '—'}
                          </td>
                          <td className="max-w-48 px-5 py-4 text-slate-600">
                            {item.symptoms || '—'}
                          </td>
                          <td className="max-w-64 px-5 py-4">
                            <ul className="space-y-1">
                              {getRiskFlags(item.riskFlags).map((flag, index) => (
                                <li key={index} className="text-xs leading-5 text-slate-600">
                                  • {flag}
                                </li>
                              ))}
                            </ul>
                          </td>
                          <td className="px-5 py-4">
                            <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${
                              needsFollowUp
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}>
                              {needsFollowUp
                                ? <AlertTriangle size={13} />
                                : <CheckCircle size={13} />}
                              {needsFollowUp ? 'Follow-up needed' : 'No flags identified'}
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

          <p className="flex items-start gap-2 text-xs leading-5 text-slate-500">
            <Clock size={15} className="mt-0.5 shrink-0" />
            Screening records are preliminary indicators, not medical diagnoses. Clinical interpretation and follow-up should be performed by qualified healthcare professionals.
          </p>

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

export default VHOHealthScreenings
