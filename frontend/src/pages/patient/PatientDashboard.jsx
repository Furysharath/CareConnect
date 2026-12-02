
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  HeartPulse, LayoutDashboard, CalendarDays, Stethoscope, FileText,
  Pill, UserRound, LogOut, Bell, RefreshCw, Plus, X, Upload,
  CheckCircle2, AlertCircle, Download, Search, MapPin,
  Phone, Droplet, ClipboardList
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'
import './PatientDashboard.css'

const emptyProfile = {
  dateOfBirth: '',
  gender: '',
  phone: '',
  address: '',
  bloodGroup: '',
  emergencyContact: ''
}

const navItems = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'appointments', label: 'Appointments', icon: CalendarDays },
  { id: 'doctors', label: 'Find Doctors', icon: Stethoscope },
  { id: 'records', label: 'Medical Records', icon: FileText },
  { id: 'prescriptions', label: 'Prescriptions', icon: Pill }
]

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString([], {
        dateStyle: 'medium',
        timeStyle: value.includes('T') ? 'short' : undefined
      })
}

function statusStyle(status) {
  const value = String(status || '').toUpperCase()

  if (value === 'CONFIRMED' || value === 'COMPLETED')
    return 'bg-emerald-50 text-emerald-700'

  if (value === 'CANCELLED')
    return 'bg-rose-50 text-rose-700'

  return 'bg-amber-50 text-amber-700'
}

function PatientDashboard() {
  const navigate = useNavigate()
  const username = localStorage.getItem('username') || 'Patient'

  const [activeTab, setActiveTab] = useState('overview')
  const [profile, setProfile] = useState(null)
  const [profileForm, setProfileForm] = useState(emptyProfile)
  const [appointments, setAppointments] = useState([])
  const [doctors, setDoctors] = useState([])
  const [consultations, setConsultations] = useState([])
  const [prescriptions, setPrescriptions] = useState([])
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [profileMissing, setProfileMissing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [showBooking, setShowBooking] = useState(false)
  const [selectedDoctor, setSelectedDoctor] = useState(null)
  const [booking, setBooking] = useState({
    appointmentDateTime: '',
    reason: ''
  })
  const [minimumDateTime] = useState(() => {
    const now = new Date()
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
    return now.toISOString().slice(0, 16)
  })
  const [saving, setSaving] = useState(false)
  const [reportForm, setReportForm] = useState({
    reportName: '',
    reportType: 'Lab Report',
    file: null
  })

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')

    const results = await Promise.allSettled([
      api.get('/patient/profile'),
      api.get('/appointments/patient'),
      api.get('/doctors'),
      api.get('/consultations/patient'),
      api.get('/prescriptions/patient'),
      api.get('/patient/reports')
    ])

    const [
      profileResult,
      appointmentResult,
      doctorResult,
      consultationResult,
      prescriptionResult,
      reportResult
    ] = results

    if (profileResult.status === 'fulfilled') {
      setProfile(profileResult.value.data)
      setProfileMissing(false)

      const p = profileResult.value.data

      setProfileForm({
        dateOfBirth: p.dateOfBirth || '',
        gender: p.gender || '',
        phone: p.phone || '',
        address: p.address || '',
        bloodGroup: p.bloodGroup || '',
        emergencyContact: p.emergencyContact || ''
      })
    } else if (profileResult.reason?.response?.status === 404) {
      setProfile(null)
      setProfileMissing(true)
    } else {
      setError(
        'Unable to load your patient profile. Please sign in again if the problem continues.'
      )
    }

    if (appointmentResult.status === 'fulfilled')
      setAppointments(
        Array.isArray(appointmentResult.value.data)
          ? appointmentResult.value.data
          : []
      )

    if (doctorResult.status === 'fulfilled')
      setDoctors(
        Array.isArray(doctorResult.value.data)
          ? doctorResult.value.data
          : []
      )

    if (consultationResult.status === 'fulfilled')
      setConsultations(
        Array.isArray(consultationResult.value.data)
          ? consultationResult.value.data
          : []
      )

    if (prescriptionResult.status === 'fulfilled')
      setPrescriptions(
        Array.isArray(prescriptionResult.value.data)
          ? prescriptionResult.value.data
          : []
      )

    if (reportResult.status === 'fulfilled')
      setReports(
        Array.isArray(reportResult.value.data)
          ? reportResult.value.data
          : []
      )

    setLoading(false)
  }, [])

  useEffect(() => {
    // Defer the initial request until after the effect has completed.
    // This avoids triggering synchronous state updates inside the effect.
    const timer = window.setTimeout(() => {
      loadData()
    }, 0)

    return () => window.clearTimeout(timer)
  }, [loadData])

  const logout = () => {
    localStorage.clear()
    navigate('/login')
  }

  const saveProfile = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')

    try {
      const response = profileMissing
        ? await api.post('/patient/profile', profileForm)
        : await api.put('/patient/profile', profileForm)

      setProfile(response.data)
      setProfileMissing(false)
      setNotice('Your patient profile has been saved.')
      await loadData()
    } catch (err) {
      setError(
        typeof err.response?.data === 'string'
          ? err.response.data
          : 'Unable to save your profile.'
      )
    } finally {
      setSaving(false)
    }
  }

  const openBooking = (doctor) => {
    setSelectedDoctor(doctor)
    setBooking({
      appointmentDateTime: '',
      reason: ''
    })
    setShowBooking(true)
  }

  const bookAppointment = async (event) => {
    event.preventDefault()
    if (!selectedDoctor) return

    setSaving(true)
    setError('')
    setNotice('')

    try {
      await api.post('/appointments', {
        doctorId: String(selectedDoctor.id),
        appointmentDateTime: booking.appointmentDateTime,
        reason: booking.reason
      })

      setShowBooking(false)
      setNotice('Appointment request submitted successfully.')
      setActiveTab('appointments')
      await loadData()
    } catch (err) {
      setError(
        typeof err.response?.data === 'string'
          ? err.response.data
          : 'Unable to book this appointment. Check the selected date and your profile.'
      )
    } finally {
      setSaving(false)
    }
  }

  const cancelAppointment = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?'))
      return

    setError('')
    setNotice('')

    try {
      await api.delete(`/appointments/${id}`)
      setNotice('Appointment cancelled.')
      await loadData()
    } catch (err) {
      setError(
        typeof err.response?.data === 'string'
          ? err.response.data
          : 'Unable to cancel this appointment.'
      )
    }
  }

  const uploadReport = async (event) => {
    event.preventDefault()

    if (!reportForm.file) {
      setError('Please choose a PDF or image file.')
      return
    }

    const data = new FormData()
    data.append('file', reportForm.file)
    data.append('reportName', reportForm.reportName)
    data.append('reportType', reportForm.reportType)

    setSaving(true)
    setError('')
    setNotice('')

    try {
      await api.post('/patient/reports', data, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })

      setReportForm({
        reportName: '',
        reportType: 'Lab Report',
        file: null
      })

      event.target.reset()
      setNotice('Medical report uploaded successfully.')
      await loadData()
    } catch (err) {
      setError(
        typeof err.response?.data === 'string'
          ? err.response.data
          : 'Unable to upload the report. PDF and image files up to 10 MB are supported.'
      )
    } finally {
      setSaving(false)
    }
  }

  const downloadReport = async (report) => {
    try {
      const response = await api.get(
        `/patient/reports/${report.id}/download`,
        { responseType: 'blob' }
      )

      const url = URL.createObjectURL(response.data)
      const link = document.createElement('a')

      link.href = url
      link.download =
        report.originalFileName ||
        report.reportName ||
        `medical-report-${report.id}`

      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch {
      setError('Unable to download this medical report.')
    }
  }

  const filteredDoctors = useMemo(
    () =>
      doctors.filter((doctor) => {
        const name =
          doctor.user?.fullName ||
          doctor.fullName ||
          ''

        const term = search.toLowerCase()

        return `${name} ${doctor.specialization || ''} ${doctor.hospitalName || ''}`
          .toLowerCase()
          .includes(term)
      }),
    [doctors, search]
  )

  const upcoming = appointments.filter(
    (item) =>
      !['CANCELLED', 'COMPLETED'].includes(
        String(item.status).toUpperCase()
      )
  )

  const stats = [
    {
      label: 'Appointments',
      value: appointments.length,
      icon: CalendarDays,
      tint: 'bg-blue-50 text-blue-700'
    },
    {
      label: 'Consultations',
      value: consultations.length,
      icon: Stethoscope,
      tint: 'bg-violet-50 text-violet-700'
    },
    {
      label: 'Prescriptions',
      value: prescriptions.length,
      icon: Pill,
      tint: 'bg-emerald-50 text-emerald-700'
    },
    {
      label: 'Medical Reports',
      value: reports.length,
      icon: FileText,
      tint: 'bg-amber-50 text-amber-700'
    }
  ]

  const renderAppointments = (items) =>
    items.length ? (
      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex min-w-0 flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-100 p-4"
          >
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <div className="shrink-0 rounded-xl bg-teal-50 p-3 text-teal-700">
                <CalendarDays size={20} />
              </div>

              <div className="min-w-0">
                <p className="break-words font-semibold text-slate-800">
                  Dr. {item.doctorName || 'Doctor'}
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  {formatDate(item.appointmentDateTime)}
                </p>

                <p className="mt-1 break-words text-sm text-slate-500">
                  {item.reason || 'General consultation'}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <span
                className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(item.status)}`}
              >
                {item.status}
              </span>

              {!['CANCELLED', 'COMPLETED'].includes(
                String(item.status).toUpperCase()
              ) && (
                <button
                  onClick={() => cancelAppointment(item.id)}
                  className="whitespace-nowrap text-sm font-medium text-rose-600 hover:text-rose-700"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    ) : (
      <EmptyState
        icon={CalendarDays}
        title="No appointments yet"
        detail="Book an appointment with an available doctor when you need care."
      />
    )

  return (
    <div className="patient-shell min-h-screen bg-slate-50 md:flex">

      <aside className="patient-sidebar hidden w-64 shrink-0 flex-col bg-slate-950 p-6 text-white md:flex">
        <div className="mb-12 flex items-center gap-3">
          <div className="rounded-xl bg-teal-500 p-2">
            <HeartPulse size={24} />
          </div>
          <span className="text-xl font-bold">CareConnect</span>
        </div>

        <p className="mb-4 text-xs uppercase tracking-wider text-slate-500">
          Patient portal
        </p>

        <nav className="space-y-2">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition ${
                activeTab === id
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon size={19} />
              {label}
            </button>
          ))}
        </nav>

        <div className="mt-auto rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-sm font-semibold">Need assistance?</p>
          <p className="mt-1 text-xs leading-5 text-slate-400">
            Contact your healthcare provider for medical advice or urgent concerns.
          </p>
        </div>

        <button
          onClick={logout}
          className="mt-5 flex items-center gap-3 p-3 text-slate-400 hover:text-white"
        >
          <LogOut size={19} />
          Sign Out
        </button>
      </aside>

      <main className="patient-main min-w-0 flex-1">

        <header className="patient-header flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 md:px-8">
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-bold text-slate-900">
              Patient Portal
            </h1>
            <p className="text-xs text-slate-500">
              Your healthcare, in one place
            </p>
          </div>

          <div className="flex min-w-0 max-w-[55%] flex-1 items-center justify-end gap-3">
            <button
              onClick={loadData}
              title="Refresh"
              className="shrink-0 rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50"
            >
              <RefreshCw size={18} />
            </button>

            <Bell size={20} className="shrink-0 text-slate-400" />

            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-100 font-bold text-teal-800">
              {username.charAt(0).toUpperCase()}
            </div>

            <div className="hidden min-w-0 flex-1 overflow-hidden sm:block">
              <p className="truncate text-sm font-semibold text-slate-800">
                {profile?.fullName || username}
              </p>
              <p className="text-xs text-slate-500">Patient</p>
            </div>
          </div>
        </header>

        <div className="flex gap-2 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2 md:hidden">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${
                activeTab === id
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </div>

        <div className="patient-content mx-auto max-w-7xl p-5 md:p-8">

          <div className="mb-7 flex min-w-0 flex-wrap items-end justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-teal-700">
                YOUR HEALTH SPACE
              </p>

              <h2 className="mt-1 text-2xl font-bold text-slate-900 md:text-3xl">
                Hello, {profile?.fullName || username}
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Manage your care, appointments and medical information.
              </p>
            </div>

            <button
              onClick={() => setActiveTab('doctors')}
              className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
            >
              <Plus size={17} />
              Book an appointment
            </button>
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              {error}
              <button
                onClick={() => setError('')}
                className="ml-auto"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {notice && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
              <CheckCircle2 size={18} />
              {notice}
              <button
                onClick={() => setNotice('')}
                className="ml-auto"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {loading && !profile && !profileMissing ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">
              <RefreshCw className="mx-auto mb-3 animate-spin" />
              Loading your healthcare information...
            </div>
          ) : (
            <>
              {(profileMissing || activeTab === 'profile') && (
                <section className="mb-6 rounded-2xl border border-teal-100 bg-white p-6 shadow-sm">
                  <div className="mb-5">
                    <h3 className="text-lg font-bold text-slate-900">
                      {profileMissing
                        ? 'Complete your patient profile'
                        : 'Your patient profile'}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      Add your details to enable appointment booking and keep your records organized.
                    </p>
                  </div>

                  <form
                    onSubmit={saveProfile}
                    className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
                  >
                    {[
                      ['dateOfBirth', 'Date of birth', 'date'],
                      ['gender', 'Gender', 'select'],
                      ['phone', 'Phone number', 'tel'],
                      ['bloodGroup', 'Blood group', 'selectBlood'],
                      ['emergencyContact', 'Emergency contact', 'tel'],
                      ['address', 'Address', 'text']
                    ].map(([name, label, type]) => (
                      <label
                        key={name}
                        className="text-sm font-medium text-slate-700"
                      >
                        {label}

                        {type === 'select' ? (
                          <select
                            required
                            value={profileForm[name]}
                            onChange={(e) =>
                              setProfileForm({
                                ...profileForm,
                                [name]: e.target.value
                              })
                            }
                            className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3"
                          >
                            <option value="">Select gender</option>
                            <option>Male</option>
                            <option>Female</option>
                            <option>Other</option>
                          </select>
                        ) : type === 'selectBlood' ? (
                          <select
                            value={profileForm[name]}
                            onChange={(e) =>
                              setProfileForm({
                                ...profileForm,
                                [name]: e.target.value
                              })
                            }
                            className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3"
                          >
                            <option value="">Select blood group</option>
                            {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((x) => (
                              <option key={x}>{x}</option>
                            ))}
                          </select>
                        ) : (
                          <input
                            required={['dateOfBirth', 'phone'].includes(name)}
                            type={type}
                            value={profileForm[name]}
                            onChange={(e) =>
                              setProfileForm({
                                ...profileForm,
                                [name]: e.target.value
                              })
                            }
                            className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 outline-none focus:border-teal-500"
                          />
                        )}
                      </label>
                    ))}

                    <div className="sm:col-span-2 lg:col-span-3">
                      <button
                        disabled={saving}
                        className="rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
                      >
                        {saving ? 'Saving...' : 'Save patient profile'}
                      </button>
                    </div>
                  </form>
                </section>
              )}

              {!profileMissing && activeTab === 'overview' && (
                <>
                  <div className="patient-stats mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {stats.map(({ label, value, icon: Icon, tint }) => (
                      <div
                        key={label}
                        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-500">
                            {label}
                          </span>
                          <span className={`rounded-xl p-2.5 ${tint}`}>
                            <Icon size={20} />
                          </span>
                        </div>
                        <p className="mt-4 text-3xl font-bold text-slate-900">
                          {value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="patient-overview-grid grid gap-6 xl:grid-cols-[1.4fr_1fr]">
                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="font-bold text-slate-900">
                            Upcoming appointments
                          </h3>
                          <p className="mt-1 text-xs text-slate-500">
                            Your scheduled doctor visits
                          </p>
                        </div>

                        <button
                          onClick={() => setActiveTab('appointments')}
                          className="shrink-0 text-sm font-semibold text-teal-700"
                        >
                          View all
                        </button>
                      </div>

                      {renderAppointments(upcoming.slice(0, 3))}
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <h3 className="font-bold text-slate-900">
                        Health profile
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        Your registered information
                      </p>

                      <div className="mt-5 space-y-4">
                        {[
                          [UserRound, 'Full name', profile?.fullName || username],
                          [Droplet, 'Blood group', profile?.bloodGroup || 'Not added'],
                          [Phone, 'Phone', profile?.phone || 'Not added'],
                          [MapPin, 'Address', profile?.address || 'Not added']
                        ].map(([Icon, label, value]) => (
                          <div key={label} className="flex items-center gap-3">
                            <span className="rounded-lg bg-slate-100 p-2 text-slate-600">
                              <Icon size={17} />
                            </span>

                            <div className="min-w-0">
                              <p className="text-xs text-slate-500">{label}</p>
                              <p className="truncate text-sm font-medium text-slate-800">
                                {value}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>

                      <button
                        onClick={() => setActiveTab('profile')}
                        className="mt-5 text-sm font-semibold text-teal-700"
                      >
                        Edit profile
                      </button>
                    </section>
                  </div>

                  <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                      <h3 className="font-bold text-slate-900">
                        Recent prescriptions
                      </h3>

                      <button
                        onClick={() => setActiveTab('prescriptions')}
                        className="text-sm font-semibold text-teal-700"
                      >
                        View all
                      </button>
                    </div>

                    {prescriptions.length ? (
                      <div className="grid gap-3 md:grid-cols-2">
                        {prescriptions.slice(0, 4).map((p) => (
                          <div
                            key={p.id}
                            className="rounded-xl bg-slate-50 p-4"
                          >
                            <p className="font-semibold text-slate-800">
                              {p.medicationName}
                            </p>
                            <p className="mt-1 text-sm text-slate-500">
                              {p.dosage || 'Dosage not specified'} · {p.frequency || 'Frequency not specified'}
                            </p>
                            <p className="mt-2 text-xs text-slate-400">
                              Prescribed {formatDate(p.prescribedDate)}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">
                        No prescriptions available yet.
                      </p>
                    )}
                  </section>
                </>
              )}

              {!profileMissing && activeTab === 'appointments' && (
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">
                        My appointments
                      </h3>
                      <p className="text-sm text-slate-500">
                        Track and manage your doctor visits.
                      </p>
                    </div>

                    <button
                      onClick={() => setActiveTab('doctors')}
                      className="rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white"
                    >
                      Book appointment
                    </button>
                  </div>

                  {renderAppointments(appointments)}
                </section>
              )}

              {!profileMissing && activeTab === 'doctors' && (
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">
                        Find a doctor
                      </h3>
                      <p className="text-sm text-slate-500">
                        Browse available healthcare professionals.
                      </p>
                    </div>

                    <div className="relative w-full sm:w-64">
                      <Search
                        size={17}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search doctors"
                        className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-teal-500"
                      />
                    </div>
                  </div>

                  {filteredDoctors.length ? (
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                      {filteredDoctors.map((doctor) => (
                        <div
                          key={doctor.id}
                          className="rounded-2xl border border-slate-200 p-5"
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                              <Stethoscope size={22} />
                            </div>

                            <div className="min-w-0">
                              <p className="break-words font-semibold text-slate-900">
                                Dr. {doctor.user?.fullName || doctor.fullName || 'Healthcare professional'}
                              </p>
                              <p className="text-sm text-teal-700">
                                {doctor.specialization || 'General'}
                              </p>
                            </div>
                          </div>

                          <div className="mt-4 space-y-2 text-sm text-slate-500">
                            <p>
                              {doctor.qualification || 'Qualification not listed'}
                              {doctor.experienceYears != null
                                ? ` · ${doctor.experienceYears} years experience`
                                : ''}
                            </p>

                            <p className="flex items-center gap-2 break-words">
                              <MapPin size={15} className="shrink-0" />
                              {doctor.hospitalName || doctor.consultationAddress || 'Location not listed'}
                            </p>

                            <p className="flex items-center gap-2">
                              <Phone size={15} className="shrink-0" />
                              {doctor.phone || 'Contact through the clinic'}
                            </p>
                          </div>

                          <button
                            onClick={() => openBooking(doctor)}
                            className="mt-5 w-full rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
                          >
                            Book appointment
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      icon={Stethoscope}
                      title="No doctors found"
                      detail="Try another search term or check back later."
                    />
                  )}
                </section>
              )}

              {!profileMissing && activeTab === 'records' && (
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="mb-5">
                    <h3 className="text-lg font-bold text-slate-900">
                      Medical records
                    </h3>
                    <p className="text-sm text-slate-500">
                      Upload and securely access your medical reports.
                    </p>
                  </div>

                  <form
                    onSubmit={uploadReport}
                    className="mb-6 grid gap-3 rounded-2xl bg-slate-50 p-4 md:grid-cols-[minmax(0,1fr)_170px_minmax(0,1.2fr)_auto] md:items-end"
                  >
                    <label className="min-w-0 text-sm font-medium text-slate-700">
                      Report name
                      <input
                        required
                        value={reportForm.reportName}
                        onChange={(e) =>
                          setReportForm({
                            ...reportForm,
                            reportName: e.target.value
                          })
                        }
                        placeholder="e.g. Blood test - June"
                        className="mt-2 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5"
                      />
                    </label>

                    <label className="min-w-0 text-sm font-medium text-slate-700">
                      Report type
                      <select
                        value={reportForm.reportType}
                        onChange={(e) =>
                          setReportForm({
                            ...reportForm,
                            reportType: e.target.value
                          })
                        }
                        className="mt-2 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5"
                      >
                        <option>Lab Report</option>
                        <option>Prescription</option>
                        <option>Scan / Imaging</option>
                        <option>Discharge Summary</option>
                        <option>Other</option>
                      </select>
                    </label>

                    <label className="min-w-0 text-sm font-medium text-slate-700">
                      Choose file
                      <input
                        required
                        type="file"
                        accept="application/pdf,image/*"
                        onChange={(e) =>
                          setReportForm({
                            ...reportForm,
                            file: e.target.files?.[0] || null
                          })
                        }
                        className="mt-2 block w-full min-w-0 text-xs text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:font-semibold file:text-teal-700"
                      />
                    </label>

                    <button
                      disabled={saving}
                      className="flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
                    >
                      <Upload size={16} />
                      {saving ? 'Uploading' : 'Upload'}
                    </button>

                    <p className="text-xs text-slate-400 md:col-span-4">
                      PDF or image files · Maximum size 10 MB
                    </p>
                  </form>

                  {reports.length ? (
                    <div className="divide-y divide-slate-100">
                      {reports.map((report) => (
                        <div
                          key={report.id}
                          className="flex flex-wrap items-center justify-between gap-3 py-4"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="shrink-0 rounded-xl bg-amber-50 p-3 text-amber-700">
                              <FileText size={20} />
                            </div>

                            <div className="min-w-0">
                              <p className="break-words font-semibold text-slate-800">
                                {report.reportName}
                              </p>
                              <p className="mt-1 break-words text-xs text-slate-500">
                                {report.reportType || 'Medical report'} · {report.originalFileName || 'Uploaded file'} · {formatDate(report.uploadedAt)}
                              </p>
                            </div>
                          </div>

                          <button
                            onClick={() => downloadReport(report)}
                            className="flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Download size={16} />
                            Download
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      icon={FileText}
                      title="No medical reports uploaded"
                      detail="Your uploaded reports will appear here."
                    />
                  )}
                </section>
              )}

              {!profileMissing && activeTab === 'prescriptions' && (
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="mb-5">
                    <h3 className="text-lg font-bold text-slate-900">
                      My prescriptions
                    </h3>
                    <p className="text-sm text-slate-500">
                      Medication details recorded by your doctor.
                    </p>
                  </div>

                  {prescriptions.length ? (
                    <div className="grid gap-4 md:grid-cols-2">
                      {prescriptions.map((p) => (
                        <div
                          key={p.id}
                          className="rounded-2xl border border-slate-200 p-5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-3">
                              <span className="shrink-0 rounded-xl bg-emerald-50 p-3 text-emerald-700">
                                <Pill size={20} />
                              </span>

                              <div className="min-w-0">
                                <p className="break-words font-semibold text-slate-900">
                                  {p.medicationName}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {formatDate(p.prescribedDate)}
                                </p>
                              </div>
                            </div>

                            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                              Prescribed
                            </span>
                          </div>

                          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                            <div>
                              <p className="text-xs text-slate-400">Dosage</p>
                              <p className="mt-1 font-medium text-slate-700">
                                {p.dosage || '—'}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs text-slate-400">Frequency</p>
                              <p className="mt-1 font-medium text-slate-700">
                                {p.frequency || '—'}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs text-slate-400">Duration</p>
                              <p className="mt-1 font-medium text-slate-700">
                                {p.durationDays ? `${p.durationDays} days` : '—'}
                              </p>
                            </div>
                          </div>

                          {p.instructions && (
                            <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
                              {p.instructions}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      icon={Pill}
                      title="No prescriptions yet"
                      detail="Prescriptions from your consultations will appear here."
                    />
                  )}
                </section>
              )}

              {!profileMissing && activeTab === 'overview' && (
                <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-center gap-2">
                    <ClipboardList size={18} className="text-teal-700" />
                    <h3 className="font-bold text-slate-900">
                      Recent consultations
                    </h3>
                  </div>

                  {consultations.length ? (
                    <div className="space-y-3">
                      {consultations.slice(0, 3).map((c) => (
                        <div
                          key={c.id}
                          className="rounded-xl bg-slate-50 p-4"
                        >
                          <div className="flex flex-wrap justify-between gap-2">
                            <p className="font-semibold text-slate-800">
                              {c.diagnosis || 'Consultation'}
                            </p>
                            <span className="text-xs text-slate-400">
                              {formatDate(c.createdAt)}
                            </span>
                          </div>

                          {c.treatmentPlan && (
                            <p className="mt-2 text-sm text-slate-600">
                              {c.treatmentPlan}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500">
                      Your completed consultations will appear here.
                    </p>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      </main>

      {showBooking && selectedDoctor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-xl font-bold text-slate-900">
                  Book an appointment
                </h3>
                <p className="mt-1 break-words text-sm text-slate-500">
                  Dr. {selectedDoctor.user?.fullName || selectedDoctor.fullName || 'Healthcare professional'} · {selectedDoctor.specialization}
                </p>
              </div>

              <button
                onClick={() => setShowBooking(false)}
                className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={bookAppointment} className="space-y-4">
              <label className="block text-sm font-medium text-slate-700">
                Appointment date and time
                <input
                  required
                  type="datetime-local"
                  min={minimumDateTime}
                  value={booking.appointmentDateTime}
                  onChange={(e) =>
                    setBooking({
                      ...booking,
                      appointmentDateTime: e.target.value
                    })
                  }
                  className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3"
                />
              </label>

              <label className="block text-sm font-medium text-slate-700">
                Reason for visit
                <textarea
                  required
                  rows={3}
                  maxLength={1000}
                  value={booking.reason}
                  onChange={(e) =>
                    setBooking({
                      ...booking,
                      reason: e.target.value
                    })
                  }
                  placeholder="Briefly describe why you need a consultation"
                  className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3"
                />
              </label>

              <div className="flex flex-wrap justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBooking(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>

                <button
                  disabled={saving}
                  className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {saving ? 'Submitting...' : 'Confirm booking'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function EmptyState({ icon: Icon, title, detail }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 px-5 py-10 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
        <Icon size={22} />
      </span>
      <p className="mt-3 font-semibold text-slate-800">{title}</p>
      <p className="mt-1 text-sm text-slate-500">{detail}</p>
    </div>
  )
}

export default PatientDashboard
