import { useState } from 'react'
import { HeartPulse, Eye, EyeOff, ArrowRight, ShieldCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'
import './Login.css'

function Login() {
  const [showPassword, setShowPassword] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await api.post('/auth/login', { username, password })
      const { token, role, username: loggedInUser } = response.data

      localStorage.setItem('token', token)
      localStorage.setItem('role', role)
      localStorage.setItem('username', loggedInUser)

      const dashboards = {
        ADMIN: '/admin',
        VHO: '/vho',
        DOCTOR: '/doctor',
        SPECIALIST: '/specialist',
        PATIENT: '/patient',
      }

      navigate(dashboards[role] || '/login')
    } catch (err) {
      setError(
        err.response?.data?.message ||
        (typeof err.response?.data === 'string'
          ? err.response.data
          : 'Unable to login. Please try again.')
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="cc-login-page container-fluid p-0">
      <div className="row g-0 min-vh-100">
        <section className="cc-login-intro col-lg-6 d-none d-lg-flex flex-column justify-content-between p-5">
          <div className="cc-brand">
            <span className="cc-brand-icon"><HeartPulse size={27} /></span>
            <span>CareConnect</span>
          </div>

          <div className="cc-intro-copy">
            <span className="cc-eyebrow">SMART HEALTHCARE MANAGEMENT</span>
            <h1>Better care.<br />Healthier communities.</h1>
            <p>
              Connecting patients, doctors and healthcare workers through
              one intelligent healthcare platform.
            </p>
            <div className="cc-intro-points">
              <span><ShieldCheck size={18} /> Secure patient information</span>
              <span><HeartPulse size={18} /> Connected healthcare services</span>
            </div>
          </div>

          <p className="cc-copyright">© 2026 CareConnect. All rights reserved.</p>
        </section>

        <section className="col-lg-6 d-flex align-items-center justify-content-center p-4 p-sm-5">
          <div className="cc-login-card w-100">
            <div className="cc-brand cc-mobile-brand d-lg-none mb-5">
              <span className="cc-brand-icon"><HeartPulse size={25} /></span>
              <span>CareConnect</span>
            </div>

            <div className="mb-4">
              <span className="cc-eyebrow">WELCOME BACK</span>
              <h2 className="cc-login-title mt-2">Sign in to your account</h2>
              <p className="text-secondary mb-0">
                Enter your credentials to access your dashboard.
              </p>
            </div>

            <form onSubmit={handleLogin}>
              <div className="mb-3">
                <label htmlFor="cc-username" className="form-label fw-semibold">
                  Username
                </label>
                <input
                  id="cc-username"
                  type="text"
                  className="form-control form-control-lg cc-input"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  autoComplete="username"
                  required
                />
              </div>

              <div className="mb-3">
                <label htmlFor="cc-password" className="form-label fw-semibold">
                  Password
                </label>
                <div className="input-group input-group-lg">
                  <input
                    id="cc-password"
                    type={showPassword ? 'text' : 'password'}
                    className="form-control cc-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary cc-password-toggle"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}

              <button type="submit" className="btn cc-login-button btn-lg w-100 mt-3" disabled={loading}>
                {loading ? 'Signing in...' : 'Sign In'}
                {!loading && <ArrowRight size={18} />}
              </button>
            </form>

            <div className="cc-login-footer mt-4">
              <ShieldCheck size={16} />
              <span>Secure healthcare access · CareConnect</span>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}

export default Login
