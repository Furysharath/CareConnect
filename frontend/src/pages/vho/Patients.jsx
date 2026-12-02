
import { useCallback, useEffect, useState } from 'react'
import {
  Search, RefreshCw, AlertCircle, ArrowLeft, CalendarDays,
  Activity, ShieldAlert, UserRound, Upload, FileText, X, Send
} from 'lucide-react'
import api from '../../services/api'
import VHONav from '../../components/VHONav'

function Patients() {
  const [patients, setPatients] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedPatient, setSelectedPatient] = useState(null)
  const [summary, setSummary] = useState(null)
  const [riskAssessment, setRiskAssessment] = useState(null)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [screeningForm, setScreeningForm] = useState({
    age: '', systolicBloodPressure: '', diastolicBloodPressure: '',
    bloodGlucose: '', glucoseMeasurementType: 'FASTING', symptoms: ''
  })
  const [screeningFiles, setScreeningFiles] = useState([])
  const [screeningSubmitting, setScreeningSubmitting] = useState(false)
  const [screeningMessage, setScreeningMessage] = useState('')
  const [screeningError, setScreeningError] = useState('')
  const [screeningAIResult, setScreeningAIResult] = useState(null)

  const fetchPatients = useCallback(async () => {
    try {
      const response = await api.get('/vho/patients')
      setPatients(response.data)
      setError('')
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load patients.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchPatients()
    }, 0)

    return () => window.clearTimeout(timer)
  }, [fetchPatients])

  const openPatient = async patient => {
    setSelectedPatient(patient)
    setSummary(null)
    setRiskAssessment(null)
    setScreeningAIResult(null)
    setDetailsLoading(true)
    setError('')

    try {
      const [summaryResponse, riskResponse] = await Promise.all([
        api.get(`/vho/patients/${encodeURIComponent(patient.username)}/summary`),
        api.get(`/vho/patients/${encodeURIComponent(patient.username)}/risk-assessment`)
      ])
      setSummary(summaryResponse.data)
      setRiskAssessment(riskResponse.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load patient details.')
    } finally {
      setDetailsLoading(false)
    }
  }

  const downloadMedicalReport = async report => {
    try {
      const response = await api.get(
        `/vho/patients/${encodeURIComponent(selectedPatient.username)}/reports/${report.id}/download`,
        { responseType: 'blob' }
      )
      const blobUrl = window.URL.createObjectURL(response.data)
      const link = document.createElement('a')
      link.href = blobUrl
      link.download = report.originalFileName || report.reportName || `medical-report-${report.id}`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(blobUrl)
    } catch {
      setError('Unable to download this medical report.')
    }
  }

  const handleScreeningChange = event => {
    const { name, value } = event.target
    setScreeningForm(current => ({ ...current, [name]: value }))
  }

  const submitScreening = async event => {
    event.preventDefault()
    if (!selectedPatient) return

    setScreeningSubmitting(true)
    setScreeningMessage('')
    setScreeningError('')
    setScreeningAIResult(null)

    try {
      const payload = {
        age: Number(screeningForm.age),
        systolicBloodPressure: screeningForm.systolicBloodPressure ? Number(screeningForm.systolicBloodPressure) : null,
        diastolicBloodPressure: screeningForm.diastolicBloodPressure ? Number(screeningForm.diastolicBloodPressure) : null,
        bloodGlucose: screeningForm.bloodGlucose ? Number(screeningForm.bloodGlucose) : null,
        glucoseMeasurementType: screeningForm.bloodGlucose ? screeningForm.glucoseMeasurementType : null,
        symptoms: screeningForm.symptoms.trim()
      }

      const screeningResponse = await api.post(
        `/vho/patients/${encodeURIComponent(selectedPatient.username)}/screening`,
        payload
      )

      setScreeningAIResult({
        recommendation: screeningResponse.data.aiRecommendation,
        status: screeningResponse.data.aiStatus
      })

      const failedUploads = []
      for (const file of screeningFiles) {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('reportName', file.name)
        formData.append('reportType', file.type === 'application/pdf' ? 'PDF' : 'IMAGE')

        try {
          await api.post(
            `/vho/patients/${encodeURIComponent(selectedPatient.username)}/reports`,
            formData,
            { headers: { 'Content-Type': 'multipart/form-data' } }
          )
        } catch {
          failedUploads.push(file.name)
        }
      }

      const [summaryResponse, riskResponse] = await Promise.all([
        api.get(`/vho/patients/${encodeURIComponent(selectedPatient.username)}/summary`),
        api.get(`/vho/patients/${encodeURIComponent(selectedPatient.username)}/risk-assessment`)
      ])
      setSummary(summaryResponse.data)
      setRiskAssessment(riskResponse.data)
      setScreeningForm({
        age: '', systolicBloodPressure: '', diastolicBloodPressure: '',
        bloodGlucose: '', glucoseMeasurementType: 'FASTING', symptoms: ''
      })
      setScreeningFiles([])
      setScreeningMessage(
        failedUploads.length
          ? `Screening saved. These reports could not be uploaded: ${failedUploads.join(', ')}`
          : `Screening #${screeningResponse.data.screeningId} saved successfully${screeningFiles.length ? ` with ${screeningFiles.length} report(s)` : ''}.`
      )
    } catch (err) {
      setScreeningError(err.response?.data?.error || err.response?.data?.message || 'Unable to submit the health screening.')
    } finally {
      setScreeningSubmitting(false)
    }
  }

  const filteredPatients = patients.filter(patient =>
    `${patient.fullName} ${patient.username} ${patient.email} ${patient.phone || ''}`
      .toLowerCase().includes(search.toLowerCase())
  )

  const sections = [
    { title: 'Medical History', key: 'medicalHistory' },
    { title: 'Medical Reports', key: 'medicalReports' },
    { title: 'Consultations', key: 'consultations' },
    { title: 'Prescriptions', key: 'prescriptions' }
  ]

  const appointments = Array.isArray(summary?.appointments) ? summary.appointments : []
  const screenings = Array.isArray(summary?.healthScreenings) ? summary.healthScreenings : []

  const formatDate = value => {
    if (!value) return '—'
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    })
  }

  const statusStyle = status => {
    const styles = {
      BOOKED: 'bg-blue-50 text-blue-700',
      CONFIRMED: 'bg-teal-50 text-teal-700',
      COMPLETED: 'bg-green-50 text-green-700',
      CANCELLED: 'bg-red-50 text-red-700',
      'Follow-up may be needed': 'bg-amber-50 text-amber-700',
      NORMAL: 'bg-green-50 text-green-700',
      LOW: 'bg-blue-50 text-blue-700',
      MODERATE: 'bg-amber-50 text-amber-700',
      HIGH: 'bg-red-50 text-red-700'
    }
    return styles[status] || 'bg-slate-100 text-slate-700'
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <VHONav />
      <main className="flex-1 min-w-0 p-6 space-y-6">
      {selectedPatient ? (
        <>
          <div>
            <button
              onClick={() => {
                setSelectedPatient(null)
                setSummary(null)
                setRiskAssessment(null)
                setError('')
              }}
              className="flex items-center gap-2 text-teal-700 hover:text-teal-900 mb-3"
            >
              <ArrowLeft size={18} /> Back to Patients
            </button>
            <h1 className="text-2xl font-bold text-slate-900">Patient Details</h1>
            <p className="text-slate-500 mt-1">Complete healthcare information and records.</p>
          </div>

          {error && (
            <div className="p-4 rounded-xl bg-red-50 text-red-700 flex items-center gap-2">
              <AlertCircle size={18} /> {error}
            </div>
          )}

          {detailsLoading ? (
            <div className="bg-white border rounded-2xl p-12 text-center text-slate-500">
              Loading patient details...
            </div>
          ) : summary && (
            <>
              <div className="bg-white border border-slate-200 rounded-2xl p-6">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-14 h-14 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center">
                    <UserRound size={28} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">{summary.profile?.fullName}</h2>
                    <p className="text-sm text-slate-500">@{summary.profile?.username}</p>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {[
                    ['Email', summary.profile?.email],
                    ['Date of Birth', summary.profile?.dateOfBirth],
                    ['Gender', summary.profile?.gender],
                    ['Phone', summary.profile?.phone],
                    ['Blood Group', summary.profile?.bloodGroup],
                    ['Emergency Contact', summary.profile?.emergencyContact],
                    ['Address', summary.profile?.address]
                  ].map(([label, value]) => (
                    <div key={label}>
                      <p className="text-sm text-slate-500">{label}</p>
                      <p className="font-medium text-slate-800 mt-1">{value || '—'}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  ...sections,
                  { title: 'Appointments', key: 'appointments' },
                  { title: 'Health Screenings', key: 'healthScreenings' }
                ].map(section => (
                  <div key={section.key} className="bg-white border border-slate-200 rounded-xl p-5">
                    <div className="flex justify-between items-center">
                      <p className="font-medium text-slate-700">{section.title}</p>
                      <span className="text-xl font-bold">
                        {Array.isArray(summary[section.key]) ? summary[section.key].length : 0}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-5">
                  <ShieldAlert className="text-teal-600" size={22} />
                  <h3 className="text-lg font-bold text-slate-900">Risk Assessment</h3>
                </div>

                {riskAssessment ? (
                  <div className="space-y-4">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="bg-slate-50 rounded-xl p-4">
                        <p className="text-sm text-slate-500">Records Reviewed</p>
                        <p className="text-2xl font-bold mt-1">{riskAssessment.recordsReviewed ?? 0}</p>
                      </div>
                      <div className="bg-slate-50 rounded-xl p-4">
                        <p className="text-sm text-slate-500">Risk Indicators</p>
                        <p className="text-2xl font-bold mt-1">{riskAssessment.riskIndicators?.length ?? 0}</p>
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 p-4">
                      <p className="font-semibold text-slate-800">
                        {riskAssessment.status || 'Assessment available'}
                      </p>
                      {riskAssessment.riskIndicators?.length > 0 && (
                        <ul className="list-disc pl-5 mt-3 text-sm text-slate-700 space-y-1">
                          {riskAssessment.riskIndicators.map((item, index) => (
                            <li key={index}>{typeof item === 'string' ? item : JSON.stringify(item)}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {riskAssessment.disclaimer || 'This is a preliminary screening aid, not a medical diagnosis.'}
                    </p>
                  </div>
                ) : (
                  <p className="text-slate-500">No risk assessment data available.</p>
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-5">
                  <CalendarDays className="text-teal-600" size={22} />
                  <div>
                    <h3 className="font-bold text-lg text-slate-900">Appointments</h3>
                    <p className="text-sm text-slate-500">Patient appointment history</p>
                  </div>
                </div>

                {appointments.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[950px] table-fixed text-left">
                      <thead className="bg-slate-50 text-slate-500 text-sm">
                        <tr>
                          <th className="w-[18%] px-4 py-3">Appointment</th>
                          <th className="w-[12%] px-4 py-3">Doctor</th>
                          <th className="w-[14%] px-4 py-3">Specialization</th>
                          <th className="w-[18%] px-4 py-3">Hospital</th>
                          <th className="w-[23%] px-4 py-3">Reason</th>
                          <th className="w-[15%] px-4 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {appointments.map(appointment => (
                          <tr key={appointment.id} className="hover:bg-slate-50">
                            <td className="px-4 py-4 text-sm font-medium text-slate-800 break-words">{formatDate(appointment.appointmentDateTime)}</td>
                            <td className="px-4 py-4 text-sm text-slate-700 break-words">{appointment.doctor?.user?.fullName || '—'}</td>
                            <td className="px-4 py-4 text-sm text-slate-700 break-words">{appointment.doctor?.specialization || '—'}</td>
                            <td className="px-4 py-4 text-sm text-slate-700 break-words">{appointment.doctor?.hospitalName || '—'}</td>
                            <td className="px-4 py-4 text-sm text-slate-700 break-words">{appointment.reason || '—'}</td>
                            <td className="px-4 py-4">
                              <span className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${statusStyle(appointment.status)}`}>
                                {appointment.status || 'UNKNOWN'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-slate-500 text-sm">No appointments available.</p>
                )}
              </div>

              <section className="bg-white border border-slate-200 rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-6">
                  <Activity className="text-teal-600" size={23} />
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">New Health Screening</h3>
                    <p className="text-sm text-slate-500">Record current measurements and symptoms for {summary.profile?.fullName || selectedPatient.fullName}.</p>
                  </div>
                </div>

                {screeningMessage && <div className="mb-4 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">{screeningMessage}</div>}
                {screeningAIResult && (
                  <div className="mb-4 rounded-xl border border-teal-200 bg-teal-50 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <h4 className="font-semibold text-teal-900">AI Screening Recommendation</h4>
                      <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-teal-800">
                        {screeningAIResult.status || 'STATUS UNAVAILABLE'}
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
                      {screeningAIResult.recommendation || 'No AI recommendation returned.'}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">AI-generated screening support only; not a diagnosis. A healthcare professional must review the result.</p>
                  </div>
                )}
                {screeningError && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{screeningError}</div>}

                <form onSubmit={submitScreening} className="space-y-6">
                  <div>
                    <h4 className="mb-3 font-semibold text-slate-800">Vital Information</h4>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <label className="text-sm font-medium text-slate-700">Age *
                        <input required min="0" max="120" type="number" name="age" value={screeningForm.age} onChange={handleScreeningChange} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-teal-500" placeholder="Age in years" />
                      </label>
                      <label className="text-sm font-medium text-slate-700">Systolic BP (mmHg)
                        <input min="1" type="number" name="systolicBloodPressure" value={screeningForm.systolicBloodPressure} onChange={handleScreeningChange} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-teal-500" placeholder="e.g. 120" />
                      </label>
                      <label className="text-sm font-medium text-slate-700">Diastolic BP (mmHg)
                        <input min="1" type="number" name="diastolicBloodPressure" value={screeningForm.diastolicBloodPressure} onChange={handleScreeningChange} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-teal-500" placeholder="e.g. 80" />
                      </label>
                      <label className="text-sm font-medium text-slate-700">Blood Glucose (mg/dL)
                        <input min="0.1" step="0.1" type="number" name="bloodGlucose" value={screeningForm.bloodGlucose} onChange={handleScreeningChange} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-teal-500" placeholder="Optional" />
                      </label>
                    </div>
                    {screeningForm.bloodGlucose && (
                      <label className="mt-4 block max-w-xs text-sm font-medium text-slate-700">Glucose measurement type
                        <select name="glucoseMeasurementType" value={screeningForm.glucoseMeasurementType} onChange={handleScreeningChange} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5">
                          <option value="FASTING">Fasting</option>
                          <option value="RANDOM">Random</option>
                        </select>
                      </label>
                    )}
                    <p className="mt-2 text-xs text-slate-500">Enter both blood pressure values together. Glucose and blood pressure readings are optional.</p>
                  </div>

                  <div>
                    <label className="mb-2 block font-semibold text-slate-800">Patient Symptoms</label>
                    <textarea name="symptoms" maxLength="1000" rows="4" value={screeningForm.symptoms} onChange={handleScreeningChange} className="w-full rounded-xl border border-slate-300 px-3 py-3 text-sm outline-none focus:border-teal-500" placeholder="Describe symptoms reported by the patient, including when they started and how severe they are..." />
                    <p className="mt-1 text-right text-xs text-slate-400">{screeningForm.symptoms.length}/1000</p>
                  </div>

                  <div>
                    <div className="mb-2">
                      <h4 className="font-semibold text-slate-800">Existing Medical Reports</h4>
                      <p className="text-sm text-slate-500">Attach relevant reports provided by the patient (PDF, JPG or PNG; maximum 10 MB each).</p>
                    </div>
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-7 text-center hover:border-teal-400 hover:bg-teal-50/40">
                      <Upload className="mb-2 text-teal-600" size={25} />
                      <span className="text-sm font-semibold text-slate-700">Choose medical reports</span>
                      <span className="mt-1 text-xs text-slate-500">You can select multiple files</span>
                      <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" className="hidden" onChange={event => {
                        const selected = Array.from(event.target.files || [])
                        const valid = selected.filter(file => ['application/pdf', 'image/jpeg', 'image/png'].includes(file.type) && file.size <= 10 * 1024 * 1024)
                        setScreeningFiles(current => [...current, ...valid].filter((file, index, all) => all.findIndex(item => item.name === file.name && item.size === file.size) === index))
                        if (valid.length !== selected.length) setScreeningError('Some files were skipped. Only PDF, JPG and PNG files up to 10 MB are accepted.')
                        event.target.value = ''
                      }} />
                    </label>
                    {screeningFiles.length > 0 && (
                      <ul className="mt-3 space-y-2">
                        {screeningFiles.map((file, index) => (
                          <li key={`${file.name}-${index}`} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm">
                            <span className="flex min-w-0 items-center gap-2 text-slate-700"><FileText size={17} className="shrink-0 text-teal-600" /><span className="truncate">{file.name}</span><span className="shrink-0 text-xs text-slate-400">{(file.size / 1024 / 1024).toFixed(1)} MB</span></span>
                            <button type="button" onClick={() => setScreeningFiles(current => current.filter((_, i) => i !== index))} className="ml-3 text-slate-400 hover:text-red-600" aria-label={`Remove ${file.name}`}><X size={17} /></button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-slate-500">Screening results are preliminary and are not a medical diagnosis.</p>
                    <button type="submit" disabled={screeningSubmitting} className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60">
                      <Send size={16} /> {screeningSubmitting ? 'Submitting...' : 'Submit Health Screening'}
                    </button>
                  </div>
                </form>
              </section>

              <div className="bg-white border border-slate-200 rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-5">
                  <Activity className="text-teal-600" size={22} />
                  <div>
                    <h3 className="font-bold text-lg text-slate-900">Health Screenings</h3>
                    <p className="text-sm text-slate-500">Patient screening history and measurements</p>
                  </div>
                </div>

                {screenings.length > 0 ? (
                  <div className="overflow-x-auto rounded-xl border border-slate-100">
                    <table className="w-full min-w-[1450px] table-fixed text-left">
                      <thead className="bg-slate-50 text-slate-600 text-sm">
                        <tr>
                          <th className="w-[12%] px-4 py-4 font-semibold">Screening Date</th>
                          <th className="w-[5%] px-4 py-4 font-semibold">Age</th>
                          <th className="w-[11%] px-4 py-4 font-semibold">Blood Pressure</th>
                          <th className="w-[11%] px-4 py-4 font-semibold">Blood Glucose</th>
                          <th className="w-[12%] px-4 py-4 font-semibold">Symptoms</th>
                          <th className="w-[17%] px-4 py-4 font-semibold">Risk Flags</th>
                          <th className="w-[22%] px-4 py-4 font-semibold">AI Recommendation</th>
                          <th className="w-[10%] px-4 py-4 font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {screenings.map(screening => (
                          <tr key={screening.id} className="hover:bg-slate-50 align-top">
                            <td className="px-4 py-4 text-sm font-medium text-slate-800 whitespace-normal break-words">
                              {formatDate(screening.screeningDate)}
                            </td>
                            <td className="px-4 py-4 text-sm text-slate-700">
                              {screening.age ?? '—'}
                            </td>
                            <td className="px-4 py-4 text-sm text-slate-700 whitespace-normal break-words">
                              {screening.systolicBloodPressure != null && screening.diastolicBloodPressure != null
                                ? `${screening.systolicBloodPressure}/${screening.diastolicBloodPressure} mmHg`
                                : '—'}
                            </td>
                            <td className="px-4 py-4 text-sm text-slate-700 whitespace-normal break-words">
                              {screening.bloodGlucose != null
                                ? `${screening.bloodGlucose} ${screening.glucoseMeasurementType || ''}`
                                : '—'}
                            </td>
                            <td className="px-4 py-4 text-sm text-slate-700 whitespace-normal break-words">
                              {screening.symptoms || '—'}
                            </td>
                            <td className="px-4 py-4 text-sm text-slate-700 whitespace-normal break-words">
                              {screening.riskFlags || '—'}
                            </td>
                            <td className="px-4 py-4 text-sm text-slate-700 whitespace-normal break-words">
                              {screening.aiRecommendation ? (
                                <details>
                                  <summary className="cursor-pointer font-medium text-teal-700">View recommendation</summary>
                                  <p className="mt-2 whitespace-pre-wrap">{screening.aiRecommendation}</p>
                                  <p className="mt-2 text-xs text-slate-500">AI status: {screening.aiStatus || '—'}</p>
                                </details>
                              ) : '—'}
                            </td>
                            <td className="px-4 py-4">
                              <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold whitespace-normal break-words ${statusStyle(screening.status)}`}>
                                {screening.status || '—'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-slate-500 text-sm">No health screenings available.</p>
                )}
              </div>

              {sections.map(section => {
                const records = summary[section.key] || []
                return (
                  <div key={section.key} className="bg-white border border-slate-200 rounded-2xl p-6">
                    <h3 className="font-bold text-lg text-slate-900 mb-4">{section.title}</h3>
                    {Array.isArray(records) && records.length > 0 ? (
                      <div className="space-y-3">
                        {records.map((record, index) => (
                          <details key={record.id ?? index} className="border border-slate-200 rounded-xl p-4">
                            <summary className="cursor-pointer font-medium text-slate-700">
                              {record.reportName || `${section.title} #${index + 1}`}
                            </summary>
                            {section.key === 'medicalReports' ? (
                              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                                <div className="text-sm text-slate-500">
                                  <p>{record.originalFileName || 'Medical report'}</p>
                                  <p>{record.reportType || record.contentType || 'Report'}{record.uploadedAt ? ` • ${formatDate(record.uploadedAt)}` : ''}</p>
                                </div>
                                <button type="button" onClick={() => downloadMedicalReport(record)} className="rounded-lg border border-teal-200 px-3 py-2 text-sm font-semibold text-teal-700 hover:bg-teal-50">
                                  Download report
                                </button>
                              </div>
                            ) : (
                              <pre className="mt-4 whitespace-pre-wrap break-words text-xs text-slate-600 bg-slate-50 rounded-lg p-4 overflow-x-auto">
                                {JSON.stringify(record, null, 2)}
                              </pre>
                            )}
                          </details>
                        ))}
                      </div>
                    ) : (
                      <p className="text-slate-500 text-sm">No {section.title.toLowerCase()} available.</p>
                    )}
                  </div>
                )
              })}
            </>
          )}
        </>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Patients</h1>
              <p className="text-slate-500 mt-1">Manage and view registered patients in your community.</p>
            </div>
            <button
              onClick={() => {
                setLoading(true)
                fetchPatients()
              }}
              disabled={loading}
              className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50"
            >
              <RefreshCw size={17} /> Refresh
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-sm text-slate-500">Total Patients</p>
              <h2 className="text-3xl font-bold text-slate-900 mt-2">{patients.length}</h2>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-sm text-slate-500">Search Results</p>
              <h2 className="text-3xl font-bold text-slate-900 mt-2">{filteredPatients.length}</h2>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-200">
              <div className="relative max-w-md">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search by name, username, email or phone..."
                  className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            {error && (
              <div className="m-5 p-4 rounded-lg bg-red-50 text-red-700 flex items-center gap-2">
                <AlertCircle size={18} /> {error}
              </div>
            )}

            {loading ? (
              <div className="p-12 text-center text-slate-500">Loading patients...</div>
            ) : !error && filteredPatients.length === 0 ? (
              <div className="p-12 text-center text-slate-500">No patients found.</div>
            ) : !error && (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-slate-500 text-sm">
                    <tr>
                      <th className="px-6 py-4">Patient</th>
                      <th className="px-6 py-4">Username</th>
                      <th className="px-6 py-4">Email</th>
                      <th className="px-6 py-4">Phone</th>
                      <th className="px-6 py-4">Blood Group</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredPatients.map(patient => (
                      <tr
                        key={patient.id}
                        onClick={() => openPatient(patient)}
                        className="hover:bg-teal-50 cursor-pointer transition"
                      >
                        <td className="px-6 py-4 font-medium text-slate-900">{patient.fullName}</td>
                        <td className="px-6 py-4 text-slate-600">{patient.username}</td>
                        <td className="px-6 py-4 text-slate-600">{patient.email}</td>
                        <td className="px-6 py-4 text-slate-600">{patient.phone || '—'}</td>
                        <td className="px-6 py-4 text-slate-600">{patient.bloodGroup || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
      </main>
    </div>
  )
}

export default Patients
