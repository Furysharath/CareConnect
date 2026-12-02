
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Users, Search, RefreshCw,
  CalendarDays, CheckCircle, XCircle, ClipboardList, X,
  FileText, HeartPulse, Eye, Download
} from 'lucide-react'
import api from '../../services/api'
import DoctorLayout from '../../components/doctor/DoctorLayout'

function DoctorPatients() {
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('ALL')
  const [selected, setSelected] = useState(null)
  const [saving, setSaving] = useState(false)
  const [downloadingReportId, setDownloadingReportId] = useState(null)
  const [success, setSuccess] = useState('')
  const [recordPatient, setRecordPatient] = useState(null)
  const [records, setRecords] = useState({
    medicalHistory: { loading: false, data: null, error: '' },
    screenings: { loading: false, data: null, error: '' },
    reports: { loading: false, data: null, error: '' },
    prescriptions: { loading: false, data: null, error: '' }
  })

  const [consultation, setConsultation] = useState({
    clinicalNotes: '',
    diagnosis: '',
    treatmentPlan: '',
    recommendations: ''
  })

  const [prescriptionConsultation, setPrescriptionConsultation] = useState(null)
  const [prescription, setPrescription] = useState({
    medicationName: '',
    dosage: '',
    frequency: '',
    durationDays: '',
    instructions: ''
  })

  const fetchAppointments = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await api.get('/appointments/doctor')
      setAppointments(response.data)
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load appointments.'
      )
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
      const matchesSearch =
        (item.patientName || '').toLowerCase().includes(search.toLowerCase()) ||
        (item.patientUsername || '').toLowerCase().includes(search.toLowerCase())

      const matchesFilter =
        filter === 'ALL' || item.status === filter

      return matchesSearch && matchesFilter
    })
  }, [appointments, search, filter])

  const updateStatus = async (id, status) => {
    const confirmed = window.confirm(
      `Are you sure you want to mark this appointment as ${status}?`
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    try {
      await api.patch(`/appointments/${id}/status`, { status })
      setSuccess(`Appointment ${status.toLowerCase()} successfully.`)
      await fetchAppointments()
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data ||
        'Unable to update appointment.'
      )
    }
  }

  const openConsultation = (appointment) => {
    setSelected(appointment)
    setConsultation({
      clinicalNotes: '',
      diagnosis: '',
      treatmentPlan: '',
      recommendations: ''
    })
    setError('')
    setSuccess('')
  }

  const handleConsultationChange = (e) => {
    setConsultation(previous => ({
      ...previous,
      [e.target.name]: e.target.value
    }))
  }

  const submitConsultation = async (e) => {
    e.preventDefault()

    if (!selected) return

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const response = await api.post(
        `/consultations/${selected.id}`,
        consultation
      )

      const consultationId = response.data?.id
      const patientName = selected.patientName

      setSelected(null)
      setSuccess('Consultation saved. Appointment marked completed.')
      await fetchAppointments()

      if (consultationId) {
        setPrescription({
          medicationName: '',
          dosage: '',
          frequency: '',
          durationDays: '',
          instructions: ''
        })
        setPrescriptionConsultation({ id: consultationId, patientName })
      } else {
        setError('Consultation was saved, but its ID was not returned. Prescription creation is unavailable for this consultation.')
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data ||
        'Unable to save consultation.'
      )
    } finally {
      setSaving(false)
    }
  }


  const handlePrescriptionChange = (e) => {
    setPrescription(previous => ({
      ...previous,
      [e.target.name]: e.target.value
    }))
  }

  const submitPrescription = async (e) => {
    e.preventDefault()
    if (!prescriptionConsultation) return

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const payload = {
        ...prescription,
        durationDays: prescription.durationDays
          ? Number(prescription.durationDays)
          : null
      }

      await api.post(
        `/prescriptions/${prescriptionConsultation.id}`,
        payload
      )

      setPrescriptionConsultation(null)
      setSuccess('Prescription added successfully.')
    } catch (err) {
      setError(
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Unable to save prescription.'
      )
    } finally {
      setSaving(false)
    }
  }

  const openPatientRecords = async (appointment) => {
    setRecordPatient(appointment)
    setRecords({
      medicalHistory: { loading: true, data: null, error: '' },
      screenings: { loading: true, data: null, error: '' },
      reports: { loading: true, data: null, error: '' },
      prescriptions: { loading: true, data: null, error: '' }
    })

    const username = encodeURIComponent(appointment.patientUsername)
    const endpoints = [
      ['medicalHistory', `/doctors/patients/${username}/medical-history`],
      ['screenings', `/doctors/patients/${username}/screenings`],
      ['reports', `/doctors/patients/${username}/medical-reports`],
      ['prescriptions', `/doctors/patients/${username}/prescriptions`]
    ]

    const results = await Promise.allSettled(
      endpoints.map(([, url]) => api.get(url))
    )

    setRecords(previous => {
      const next = { ...previous }

      results.forEach((result, index) => {
        const key = endpoints[index][0]

        next[key] = result.status === 'fulfilled'
          ? { loading: false, data: result.value.data, error: '' }
          : {
              loading: false,
              data: null,
              error: result.reason?.response?.data?.message ||
                result.reason?.response?.data ||
                'Unable to load this section.'
            }
      })

      return next
    })
  }

  const downloadMedicalReport = async (report) => {
    if (!recordPatient || !report?.id) return

    setDownloadingReportId(report.id)
    setRecords(previous => ({
      ...previous,
      reports: { ...previous.reports, error: '' }
    }))

    try {
      const username = encodeURIComponent(recordPatient.patientUsername)
      const response = await api.get(
        `/doctors/patients/${username}/medical-reports/${report.id}/download`,
        { responseType: 'blob' }
      )

      const blobUrl = window.URL.createObjectURL(response.data)
      const link = document.createElement('a')
      link.href = blobUrl
      link.download = report.originalFileName || report.fileName || report.reportName || 'medical-report'
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(blobUrl)
    } catch (err) {
      setRecords(previous => ({
        ...previous,
        reports: {
          ...previous.reports,
          error: err.response?.data?.message || 'Unable to download this report. Check that the backend download endpoint is available.'
        }
      }))
    } finally {
      setDownloadingReportId(null)
    }
  }

  const renderMedicalReports = (data) => {
    if (!Array.isArray(data) || data.length === 0) {
      return (
        <div className="rounded-xl bg-slate-50 px-4 py-6 text-center">
          <p className="text-sm text-slate-500">No medical reports available.</p>
        </div>
      )
    }

    return (
      <div className="grid gap-3">
        {data.map((report, index) => (
          <article key={report.id ?? index} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Report name</p>
                <p className="mt-1 text-sm font-medium text-slate-800">{report.reportName || 'Medical Report'}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">File name</p>
                <p className="mt-1 break-all text-sm text-slate-700">{report.originalFileName || report.fileName || 'Filename unavailable'}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Report type</p>
                <p className="mt-1 text-sm text-slate-700">{report.reportType || '—'}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Uploaded at</p>
                <p className="mt-1 text-sm text-slate-700">{formatFieldValue(report.uploadedAt)}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => downloadMedicalReport(report)}
              disabled={!report.id || downloadingReportId === report.id}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download size={16} />
              {downloadingReportId === report.id ? 'Downloading...' : 'Download Report'}
            </button>
          </article>
        ))}
      </div>
    )
  }

  const formatFieldLabel = (key) =>
    key
      .replace(/([A-Z])/g, ' $1')
      .replace(/[_-]/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/^./, char => char.toUpperCase())

  const formatFieldValue = (value) => {
    if (value === null || value === undefined || value === '') return '—'
    if (typeof value === 'boolean') return value ? 'Yes' : 'No'

    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}([T ].*)?$/.test(value)) {
      const date = new Date(value)
      if (!Number.isNaN(date.getTime())) {
        return value.includes('T') || value.includes(' ')
          ? date.toLocaleString()
          : date.toLocaleDateString()
      }
    }

    if (Array.isArray(value)) return value.length ? value.join(', ') : '—'
    if (typeof value === 'object') return JSON.stringify(value)
    return String(value)
  }

  const renderRecordData = (data, section) => {
    if (data === null || data === undefined ||
      (Array.isArray(data) && data.length === 0) ||
      (typeof data === 'object' && !Array.isArray(data) && Object.keys(data).length === 0)) {
      return (
        <div className="rounded-xl bg-slate-50 px-4 py-6 text-center">
          <p className="text-sm text-slate-500">No {section.toLowerCase()} available.</p>
        </div>
      )
    }

    const items = Array.isArray(data) ? data : [data]
    const hiddenFields = new Set(['patient', 'user', 'password', 'createdBy', 'updatedBy'])

    return (
      <div className="grid gap-3">
        {items.map((item, index) => {
          if (item === null || typeof item !== 'object') {
            return (
              <div key={index} className="rounded-xl border border-slate-200 p-4">
                <p className="text-sm text-slate-700">{formatFieldValue(item)}</p>
              </div>
            )
          }

          const entries = Object.entries(item).filter(([key, value]) =>
            !hiddenFields.has(key) &&
            value !== null &&
            value !== undefined &&
            typeof value !== 'object'
          )

          const nestedEntries = Object.entries(item).filter(([key, value]) =>
            !hiddenFields.has(key) &&
            value !== null &&
            typeof value === 'object' &&
            !Array.isArray(value)
          )

          return (
            <article key={item.id ?? index} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="grid sm:grid-cols-2 gap-x-5 gap-y-3">
                {entries.map(([key, value]) => (
                  <div key={key} className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                      {formatFieldLabel(key)}
                    </p>
                    <p className="mt-1 break-words text-sm font-medium text-slate-800">
                      {formatFieldValue(value)}
                    </p>
                  </div>
                ))}
              </div>

              {nestedEntries.map(([key, value]) => (
                <div key={key} className="mt-3 rounded-lg bg-slate-50 p-3">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {formatFieldLabel(key)}
                  </p>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {Object.entries(value)
                      .filter(([nestedKey, nestedValue]) =>
                        !hiddenFields.has(nestedKey) &&
                        nestedValue !== null &&
                        typeof nestedValue !== 'object'
                      )
                      .map(([nestedKey, nestedValue]) => (
                        <div key={nestedKey}>
                          <p className="text-xs text-slate-400">
                            {formatFieldLabel(nestedKey)}
                          </p>
                          <p className="mt-1 break-words text-sm text-slate-700">
                            {formatFieldValue(nestedValue)}
                          </p>
                        </div>
                      ))}
                  </div>
                </div>
              ))}
            </article>
          )
        })}
      </div>
    )
  }

  const statusStyle = {
    BOOKED: 'bg-amber-50 text-amber-700',
    CONFIRMED: 'bg-blue-50 text-blue-700',
    COMPLETED: 'bg-green-50 text-green-700',
    CANCELLED: 'bg-red-50 text-red-700'
  }

  return (
    <DoctorLayout
      title="Patient Management"
      subtitle="Manage appointments and patient consultations"
    >
      <main className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">

        <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              Patient Management
            </h2>
            <p className="text-slate-500 mt-1">
              Manage your appointments and patient consultations.
            </p>
          </div>

          <button
            onClick={fetchAppointments}
            disabled={loading}
            className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-4 py-2 hover:border-teal-500 disabled:opacity-50"
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-5">
            {typeof error === 'string' ? error : 'Something went wrong.'}
          </div>
        )}

        {success && (
          <div className="bg-teal-50 text-teal-700 p-4 rounded-xl mb-5">
            {success}
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-2xl p-5 mb-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 border border-slate-200 rounded-xl px-3">
              <Search size={19} className="text-slate-400" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search patient name or username..."
                className="w-full py-3 outline-none text-sm"
              />
            </div>

            <select
              value={filter}
              onChange={e => setFilter(e.target.value)}
              className="border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="ALL">All Appointments</option>
              <option value="BOOKED">Booked</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex justify-between items-center">
            <div>
              <h3 className="font-bold text-slate-900 text-lg">
                Patient Appointments
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                {filteredAppointments.length} appointments found
              </p>
            </div>
            <CalendarDays className="text-teal-600" size={23} />
          </div>

          {loading ? (
            <p className="p-8 text-center text-slate-500">
              Loading appointments...
            </p>
          ) : filteredAppointments.length === 0 ? (
            <div className="text-center py-14">
              <Users size={38} className="mx-auto text-slate-300 mb-3" />
              <p className="font-medium text-slate-600">
                No appointments found.
              </p>
              <p className="text-sm text-slate-400 mt-1">
                Try changing your search or filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Patient</th>
                    <th className="px-5 py-4">Appointment</th>
                    <th className="px-5 py-4">Reason</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAppointments.map(item => (
                    <tr
                      key={item.id}
                      className="border-t border-slate-100 hover:bg-slate-50"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">
                          {item.patientName}
                        </p>
                        <p className="text-xs text-slate-500">
                          @{item.patientUsername}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-slate-600 whitespace-nowrap">
                        {new Date(item.appointmentDateTime).toLocaleString()}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {item.reason || 'General consultation'}
                      </td>

                      <td className="px-5 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusStyle[item.status] || 'bg-slate-100 text-slate-600'}`}>
                          {item.status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => openPatientRecords(item)}
                            className="text-xs px-3 py-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200"
                          >
                            <span className="inline-flex items-center gap-1">
                              <Eye size={14} /> View Records
                            </span>
                          </button>
                          {item.status === 'BOOKED' && (
                            <>
                              <button
                                onClick={() => updateStatus(item.id, 'CONFIRMED')}
                                className="text-xs px-3 py-2 rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100"
                              >
                                Confirm
                              </button>
                              <button
                                onClick={() => updateStatus(item.id, 'CANCELLED')}
                                className="text-xs px-3 py-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                              >
                                Cancel
                              </button>
                            </>
                          )}

                          {item.status === 'CONFIRMED' && (
                            <button
                              onClick={() => openConsultation(item)}
                              className="text-xs px-3 py-2 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100"
                            >
                              Start Consultation
                            </button>
                          )}

                          {item.status === 'COMPLETED' && (
                            <span className="text-xs text-green-700 flex items-center gap-1">
                              <CheckCircle size={15} />
                              Completed
                            </span>
                          )}

                          {item.status === 'CANCELLED' && (
                            <span className="text-xs text-red-600 flex items-center gap-1">
                              <XCircle size={15} />
                              Cancelled
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {recordPatient && (
        <div className="fixed inset-0 z-40 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-5 md:p-7">
            <div className="flex justify-between items-start gap-4 mb-6">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  Patient Medical Records
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  {recordPatient.patientName} (@{recordPatient.patientUsername})
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Records are shown only when the backend authorizes access.
                </p>
              </div>
              <button
                onClick={() => setRecordPatient(null)}
                className="text-slate-400 hover:text-slate-700"
                aria-label="Close patient records"
              >
                <X size={23} />
              </button>
            </div>

            <div className="space-y-5">
              {[
                ['medicalHistory', 'Medical History', <FileText size={19} />],
                ['screenings', 'Health Screenings', <HeartPulse size={19} />],
                ['reports', 'Medical Reports', <FileText size={19} />],
                ['prescriptions', 'Prescriptions', <ClipboardList size={19} />]
              ].map(([key, title, icon]) => (
                <section key={key} className="border border-slate-200 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-3 text-slate-800">
                    <span className="text-teal-600">{icon}</span>
                    <h4 className="font-semibold">{title}</h4>
                  </div>

                  {records[key].loading ? (
                    <p className="text-sm text-slate-500">Loading {title.toLowerCase()}...</p>
                  ) : records[key].error ? (
                    <p className="text-sm text-red-600">
                      {typeof records[key].error === 'string'
                        ? records[key].error
                        : 'Unable to load this section.'}
                    </p>
                  ) : (
                    key === 'reports'
                      ? renderMedicalReports(records[key].data)
                      : renderRecordData(records[key].data, title)
                  )}
                </section>
              ))}
            </div>
          </div>
        </div>
      )}


      {prescriptionConsultation && (
        <div className="fixed inset-0 z-[60] bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-xl font-bold text-slate-900">Add Prescription</h3>
                <p className="text-sm text-slate-500 mt-1">
                  Patient: {prescriptionConsultation.patientName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPrescriptionConsultation(null)}
                disabled={saving}
                className="text-slate-400 hover:text-slate-700"
                aria-label="Close prescription form"
              >
                <X size={23} />
              </button>
            </div>

            <form onSubmit={submitPrescription} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Medication Name *
                </label>
                <input
                  name="medicationName"
                  value={prescription.medicationName}
                  onChange={handlePrescriptionChange}
                  required
                  maxLength={200}
                  className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Enter medication name"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Dosage</label>
                  <input
                    name="dosage"
                    value={prescription.dosage}
                    onChange={handlePrescriptionChange}
                    maxLength={200}
                    className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="e.g. 500 mg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Frequency</label>
                  <input
                    name="frequency"
                    value={prescription.frequency}
                    onChange={handlePrescriptionChange}
                    maxLength={200}
                    className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="e.g. Twice daily"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Duration (days)</label>
                  <input
                    type="number"
                    name="durationDays"
                    value={prescription.durationDays}
                    onChange={handlePrescriptionChange}
                    min="1"
                    step="1"
                    className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="e.g. 5"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Instructions</label>
                <textarea
                  name="instructions"
                  value={prescription.instructions}
                  onChange={handlePrescriptionChange}
                  maxLength={1000}
                  rows={3}
                  className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Enter medication instructions"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setPrescriptionConsultation(null)}
                  disabled={saving}
                  className="px-5 py-2.5 border border-slate-200 rounded-xl text-slate-600"
                >
                  Skip
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl disabled:opacity-50"
                >
                  <ClipboardList size={17} />
                  {saving ? 'Saving...' : 'Save Prescription'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  New Consultation
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  Patient: {selected.patientName}
                </p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X size={23} />
              </button>
            </div>

            <form onSubmit={submitConsultation} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Clinical Notes *
                </label>
                <textarea
                  name="clinicalNotes"
                  value={consultation.clinicalNotes}
                  onChange={handleConsultationChange}
                  maxLength={3000}
                  required
                  rows={4}
                  className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Enter examination findings and clinical observations"
                />
                <p className="text-xs text-slate-400 text-right">
                  {consultation.clinicalNotes.length}/3000
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Diagnosis *
                </label>
                <textarea
                  name="diagnosis"
                  value={consultation.diagnosis}
                  onChange={handleConsultationChange}
                  maxLength={2000}
                  required
                  rows={3}
                  className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Enter diagnosis"
                />
                <p className="text-xs text-slate-400 text-right">
                  {consultation.diagnosis.length}/2000
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Treatment Plan
                </label>
                <textarea
                  name="treatmentPlan"
                  value={consultation.treatmentPlan}
                  onChange={handleConsultationChange}
                  maxLength={2000}
                  rows={3}
                  className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Enter treatment plan"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Recommendations
                </label>
                <textarea
                  name="recommendations"
                  value={consultation.recommendations}
                  onChange={handleConsultationChange}
                  maxLength={2000}
                  rows={3}
                  className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Enter patient recommendations"
                />
              </div>

              <div className="bg-amber-50 text-amber-800 text-sm p-3 rounded-xl">
                Saving this consultation will automatically mark the appointment as completed.
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  disabled={saving}
                  className="px-5 py-2.5 border border-slate-200 rounded-xl text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl disabled:opacity-50"
                >
                  <ClipboardList size={17} />
                  {saving ? 'Saving...' : 'Save Consultation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DoctorLayout>
  )
}

export default DoctorPatients
