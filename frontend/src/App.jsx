
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import Login from './pages/auth/Login'
import AdminDashboard from './pages/admin/AdminDashboard'
import BlockchainLedger from './pages/admin/BlockchainLedger'
import SpecialistDashboard from './pages/specialist/SpecialistDashboard'
import PatientDashboard from './pages/patient/PatientDashboard'

import DoctorDashboard from './pages/doctor/DoctorDashboard'
import DoctorProfile from './pages/doctor/DoctorProfile'
import DoctorPatients from './pages/doctor/DoctorPatients'

import VHODashboard from './pages/vho/VHODashboard'
import Patients from './pages/vho/Patients'
import VHOHealthScreenings from './pages/vho/VHOHealthScreenings'
import VHOAppointments from './pages/vho/VHOAppointments'
import VHORecords from './pages/vho/VHORecords'

function App() {
  return (
    <BrowserRouter>
      <div className="cc-application">
        <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />

        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/blockchain" element={<BlockchainLedger />} />
        <Route path="/specialist" element={<SpecialistDashboard />} />

        {/* Patient */}
        <Route path="/patient" element={<PatientDashboard />} />

        {/* Doctor */}
        <Route path="/doctor" element={<DoctorDashboard />} />
        <Route path="/doctor/profile" element={<DoctorProfile />} />
        <Route path="/doctor/patients" element={<DoctorPatients />} />

        {/* VHO */}
        <Route path="/vho" element={<VHODashboard />} />
        <Route path="/vho/patients" element={<Patients />} />
        <Route path="/vho/screenings" element={<VHOHealthScreenings />} />
        <Route path="/vho/appointments" element={<VHOAppointments />} />
        <Route path="/vho/records" element={<VHORecords />} />

        <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}

export default App
