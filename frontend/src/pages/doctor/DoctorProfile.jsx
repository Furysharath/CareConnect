import { useCallback, useEffect, useState } from 'react'
import { Save, RefreshCw, UserRound } from 'lucide-react'
import api from '../../services/api'
import DoctorLayout from '../../components/doctor/DoctorLayout'

function DoctorProfile() {
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState({
    specialization: '',
    qualification: '',
    experienceYears: '',
    hospitalName: '',
    consultationAddress: '',
    phone: '',
    available: true
  })

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const fetchProfile = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await api.get('/doctors/profile')
      const data = response.data

      setProfile(data)
      setForm({
        specialization: data.specialization || '',
        qualification: data.qualification || '',
        experienceYears: data.experienceYears ?? '',
        hospitalName: data.hospitalName || '',
        consultationAddress: data.consultationAddress || '',
        phone: data.phone || '',
        available: data.available ?? true
      })
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load doctor profile.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(fetchProfile, 0)
    return () => window.clearTimeout(timer)
  }, [fetchProfile])

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm(previous => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const response = await api.put('/doctors/profile', {
        ...form,
        experienceYears: Number(form.experienceYears)
      })
      setProfile(response.data)
      setSuccess('Doctor profile updated successfully.')
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data ||
        'Unable to update doctor profile.'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <DoctorLayout title="My Profile" subtitle="Manage your professional information">
      <main className="mx-auto w-full max-w-5xl p-4 sm:p-6 lg:p-8">
        <div className="mb-7">
          <p className="text-sm font-medium text-teal-700">Account settings</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Professional Profile
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Manage your professional and consultation information.
          </p>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading doctor profile...
          </div>
        ) : (
          <>
            <section className="mb-6 flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                <UserRound size={30} />
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-semibold text-slate-900">
                  {profile?.user?.fullName || 'Doctor'}
                </h3>
                <p className="text-sm text-slate-500">
                  @{profile?.user?.username || ''}
                </p>
              </div>
            </section>

            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-8"
            >
              {error && (
                <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {typeof error === 'string' ? error : 'Unable to save profile.'}
                </div>
              )}
              {success && (
                <div className="mb-5 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-700">
                  {success}
                </div>
              )}

              <div className="mb-6">
                <h3 className="font-semibold text-slate-900">Professional Details</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Keep your qualifications and clinic information up to date.
                </p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Specialization</label>
                  <input
                    name="specialization"
                    value={form.specialization}
                    onChange={handleChange}
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="e.g. Cardiology"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Qualification</label>
                  <input
                    name="qualification"
                    value={form.qualification}
                    onChange={handleChange}
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="e.g. MBBS, MD"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Years of Experience</label>
                  <input
                    name="experienceYears"
                    type="number"
                    min="0"
                    value={form.experienceYears}
                    onChange={handleChange}
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="Years of experience"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Hospital Name</label>
                  <input
                    name="hospitalName"
                    value={form.hospitalName}
                    onChange={handleChange}
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="Hospital or clinic name"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Phone Number</label>
                  <input
                    name="phone"
                    type="tel"
                    value={form.phone}
                    onChange={handleChange}
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="Phone number"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Availability</label>
                  <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-4 py-3">
                    <input
                      type="checkbox"
                      name="available"
                      checked={form.available}
                      onChange={handleChange}
                      className="h-4 w-4 accent-teal-600"
                    />
                    <span className="text-sm text-slate-700">Available for appointments</span>
                  </label>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-slate-700">Consultation Address</label>
                  <textarea
                    name="consultationAddress"
                    value={form.consultationAddress}
                    onChange={handleChange}
                    rows={3}
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="Enter consultation address"
                  />
                </div>
              </div>

              <div className="mt-8 flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={fetchProfile}
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-slate-600 hover:border-teal-500 disabled:opacity-50"
                >
                  <RefreshCw size={17} />
                  Reload
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-white hover:bg-teal-700 disabled:opacity-50"
                >
                  <Save size={17} />
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </>
        )}
      </main>
    </DoctorLayout>
  )
}

export default DoctorProfile
