import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import PrivateRoute from './components/PrivateRoute'
import Sidebar from './components/Sidebar'

import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Parcels from './pages/Parcels'
import ParcelDetail from './pages/ParcelDetail'
import Irrigation from './pages/Irrigation'
import Predictions from './pages/Predictions'
import Notifications from './pages/Notifications'
import Settings from './pages/Settings'

function Layout({ children }) {
  return (
    <div className="flex">
      <Sidebar />
      <main className="flex-1 p-8">{children}</main>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/" element={<PrivateRoute><Layout><Dashboard /></Layout></PrivateRoute>} />
        <Route path="/parcelles" element={<PrivateRoute><Layout><Parcels /></Layout></PrivateRoute>} />
        <Route path="/parcelles/:id" element={<PrivateRoute><Layout><ParcelDetail /></Layout></PrivateRoute>} />
        <Route path="/irrigation" element={<PrivateRoute><Layout><Irrigation /></Layout></PrivateRoute>} />
        <Route path="/predictions" element={<PrivateRoute><Layout><Predictions /></Layout></PrivateRoute>} />
        <Route path="/notifications" element={<PrivateRoute><Layout><Notifications /></Layout></PrivateRoute>} />
        <Route path="/parametres" element={<PrivateRoute><Layout><Settings /></Layout></PrivateRoute>} />
      </Routes>
    </AuthProvider>
  )
}
