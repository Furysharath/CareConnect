
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Search, RefreshCw, FileText, ClipboardList, Stethoscope,
  Pill, AlertCircle, ChevronDown, HeartPulse, CalendarDays,
  UserRound, FileCheck
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'
import VHONav from '../../components/VHONav'

  const recordTypes = [
    { key: 'ALL', label: 'All Records', icon: FileText },
    { key: 'medicalHistory', label: 'Medical History', icon: ClipboardList },
    { key: 'medicalReports', label: 'Medical Reports', icon: FileText },
    { key: 'consultations', label: 'Consultations', icon: Stethoscope },
    { key: 'prescriptions', label: 'Prescriptions', icon: Pill }
  ]

function VHORecords() {
  const navigate = useNavigate()

  const [records, setRecords] = useState([])
  const [search, setSearch] = useState('')
  const [type, setType] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchRecords = useCallback(async () => {
    try {
      const response = await api.get('/vho/patients')
      const patients = response.data || []

      const summaries = await Promise.all(
        patients.map(async patient => {
          try {
            const result = await api.get(
              `/vho/patients/${encodeURIComponent(patient.username)}/summary`
            )
            return { patient, summary: result.data }
          } catch {
            return { patient, summary: null }
          }
        })
      )

      const allRecords = []

      summaries.forEach(({ patient, summary }) => {
        if (!summary) return

        recordTypes.slice(1).forEach(category => {
          const items = Array.isArray(summary[category.key])
            ? summary[category.key]
            : []

          items.forEach((record, index) => {
            allRecords.push({
              id: `${patient.username}-${category.key}-${record.id ?? index}`,
              patientName: patient.fullName || summary.profile?.fullName || patient.username,
              username: patient.username,
              category: category.key,
              categoryLabel: category.label,
              record
            })
          })
        })
      })

      setRecords(allRecords)
      setError('')
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load medical records.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchRecords()
    }, 0)

    return () => window.clearTimeout(timer)
  }, [fetchRecords])

  const filteredRecords = useMemo(() => {
    return records.filter(item => {
      const matchesType = type === 'ALL' || item.category === type
      const text = `${item.patientName} ${item.username} ${item.categoryLabel} ${JSON.stringify(item.record)}`
      return matchesType && text.toLowerCase().includes(search.toLowerCase())
    })
  }, [records, search, type])

  const counts = useMemo(() => ({
    total: records.length,
    history: records.filter(r => r.category === 'medicalHistory').length,
    reports: records.filter(r => r.category === 'medicalReports').length,
    consultations: records.filter(r => r.category === 'consultations').length,
    prescriptions: records.filter(r => r.category === 'prescriptions').length
  }), [records])

  const formatDate = value => {
    if (!value) return ''

    const date = new Date(value)

    return Number.isNaN(date.getTime())
      ? String(value)
      : date.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        })
  }

  const getRecordDate = record =>
    record.date || record.createdAt || record.reportDate ||
    record.consultationDate || record.prescriptionDate ||
    record.diagnosisDate || record.appointment?.appointmentDateTime

  const isUuid = value =>
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(value)

  const getRecordTitle = (record, category) => {
    const candidates = category === 'medicalReports'
      ? [
          record.originalFileName,
          record.originalFilename,
          record.documentName,
          record.reportName,
          record.title,
          record.reportType
        ]
      : [
          record.conditionName,
          record.diagnosis,
          record.title,
          record.medicineName,
          record.name,
          record.description
        ]

    const title = candidates.find(value =>
      typeof value === 'string' && value.trim() && !isUuid(value)
    )

    if (title) return title

    if (category === 'medicalReports') return 'Uploaded Medical Report'
    if (category === 'medicalHistory') return 'Medical History Record'
    if (category === 'consultations') return 'Clinical Consultation'
    if (category === 'prescriptions') return 'Prescription'

    return 'Medical Record'
  }

  const fieldLabel = key =>
    key
      .replace(/([A-Z])/g, ' $1')
      .replace(/[_-]/g, ' ')
      .replace(/^./, char => char.toUpperCase())

  const formatValue = (key, value) => {
    if (value === null || value === undefined || value === '') return 'Not provided'

    if (Array.isArray(value)) {
      return value.length ? value.join(', ') : 'None'
    }

    if (typeof value === 'boolean') {
      return value ? 'Yes' : 'No'
    }

    if (typeof value === 'object') {
      return JSON.stringify(value, null, 2)
    }

    if (/date|time|createdat/i.test(key)) {
      return formatDate(value)
    }

    return String(value)
  }

  const getRecordFields = record =>
    Object.entries(record || {}).filter(([key, value]) => {
      const excluded = [
        'id', 'patient', 'user', 'password', 'token',
        'appointment', 'consultation'
      ]

      return (
        !excluded.includes(key.toLowerCase()) &&
        !/password|token|secret/i.test(key) &&
        value !== null &&
        value !== undefined &&
        value !== ''
      )
    })

  const icons = {
    medicalHistory: ClipboardList,
    medicalReports: FileText,
    consultations: Stethoscope,
    prescriptions: Pill
  }

  const statCards = [
    { label: 'Total Records', value: counts.total, icon: FileText },
    { label: 'Medical History', value: counts.history, icon: ClipboardList },
    { label: 'Medical Reports', value: counts.reports, icon: FileCheck },
    { label: 'Consultations', value: counts.consultations, icon: Stethoscope },
    { label: 'Prescriptions', value: counts.prescriptions, icon: Pill }
  ]

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <VHONav />
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6">

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-sm font-bold tracking-wider text-teal-600">
            VHO MANAGEMENT
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Medical Records
          </h1>
          <p className="text-slate-500 mt-1">
            View and manage medical records across registered patients.
          </p>
        </div>

        <button
          onClick={() => { setLoading(true); fetchRecords() }}
          disabled={loading}
          className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-50"
        >
          <RefreshCw size={17} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {statCards.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">{label}</p>
              <div className="w-9 h-9 rounded-xl bg-teal-50 flex items-center justify-center">
                <Icon size={19} className="text-teal-600" />
              </div>
            </div>
            <h2 className="text-3xl font-bold text-slate-900 mt-3">
              {value}
            </h2>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-sm">
        <div className="relative">
          <Search
            size={19}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search patient, username or medical record..."
            className="w-full pl-11 pr-4 py-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {recordTypes.map(item => {
            const Icon = item.icon

            return (
              <button
                key={item.key}
                onClick={() => setType(item.key)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
                  type === item.key
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Icon size={16} />
                {item.label}
              </button>
            )
          })}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center gap-2">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-lg text-slate-900">
              Patient Records
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {filteredRecords.length} records displayed
            </p>
          </div>
          <HeartPulse className="text-teal-600" size={23} />
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-500">
            Loading medical records...
          </div>
        ) : !error && filteredRecords.length === 0 ? (
          <div className="p-12 text-center">
            <FileText size={35} className="mx-auto text-slate-300 mb-3" />
            <p className="font-semibold text-slate-700">
              No medical records found
            </p>
            <p className="text-sm text-slate-500 mt-1">
              Try changing your search or selected category.
            </p>
          </div>
        ) : !error && (
          <div className="divide-y divide-slate-100">
            {filteredRecords.map(item => {
              const Icon = icons[item.category] || FileText
              const fields = getRecordFields(item.record)

              return (
                <details key={item.id} className="group">
                  <summary className="list-none cursor-pointer p-4 sm:p-5 hover:bg-slate-50 transition">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                      <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                        <Icon size={21} />
                      </div>

                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-slate-900 truncate">
                          {getRecordTitle(item.record, item.category)}
                        </h3>
                        <p className="text-sm text-slate-500 mt-1 flex items-center gap-1">
                          <UserRound size={14} />
                          {item.patientName} · @{item.username}
                        </p>
                      </div>

                      <div className="flex items-center flex-wrap gap-3 sm:gap-4 sm:ml-auto">
                        <span className="px-3 py-1.5 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold">
                          {item.categoryLabel}
                        </span>

                        <span className="text-sm text-slate-500 flex items-center gap-1">
                          <CalendarDays size={14} />
                          {formatDate(getRecordDate(item.record)) || 'Date unavailable'}
                        </span>

                        <ChevronDown
                          size={18}
                          className="text-slate-400 transition-transform group-open:rotate-180"
                        />
                      </div>
                    </div>
                  </summary>

                  <div className="px-4 sm:px-5 pb-5">
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                        <div>
                          <h4 className="font-bold text-slate-800">
                            Record Details
                          </h4>
                          <p className="text-xs text-slate-500 mt-1">
                            {item.categoryLabel} · {item.patientName}
                          </p>
                        </div>

                        <button
                          onClick={() => navigate('/vho/patients')}
                          className="text-sm font-semibold text-teal-700 hover:text-teal-800 hover:underline"
                        >
                          View Patient →
                        </button>
                      </div>

                      {fields.length === 0 ? (
                        <p className="text-sm text-slate-500">
                          No additional details available.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {fields.map(([key, value]) => (
                            <div
                              key={key}
                              className="bg-white border border-slate-200 rounded-lg p-3 min-w-0"
                            >
                              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-1">
                                {fieldLabel(key)}
                              </p>
                              <p className="text-sm text-slate-800 whitespace-pre-wrap break-words">
                                {formatValue(key, value)}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </details>
              )
            })}
          </div>
        )}
      </div>
      </main>
    </div>
  )
}

export default VHORecords
