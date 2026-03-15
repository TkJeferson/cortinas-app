import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './contexts/AuthContext'

import Login from './pages/Login'
import Register from './pages/Register'
import AdminLayout from './components/AdminLayout'
import ClientLayout from './components/ClientLayout'

import AdminDashboard from './pages/admin/Dashboard'
import AdminClients from './pages/admin/Clients'
import AdminEmployees from './pages/admin/Employees'
import AdminOrders from './pages/admin/Orders'
import AdminOrderDetail from './pages/admin/OrderDetail'
import AdminCurtainTypes from './pages/admin/CurtainTypes'
import AdminReports from './pages/admin/Reports'

import ClientDashboard from './pages/client/Dashboard'
import ClientNewOrder from './pages/client/NewOrder'
import ClientOrderDetail from './pages/client/OrderDetail'

function ProtectedRoute({ children, role }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (role && user.role !== role) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/meus-pedidos'} replace />
  }
  return children
}

function RootRedirect() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (user.role === 'admin') return <Navigate to="/admin" replace />
  return <Navigate to="/meus-pedidos" replace />
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<Login />} />
          <Route path="/cadastro" element={<Register />} />

          {/* Admin routes */}
          <Route path="/admin" element={
            <ProtectedRoute role="admin"><AdminLayout /></ProtectedRoute>
          }>
            <Route index element={<AdminDashboard />} />
            <Route path="clientes" element={<AdminClients />} />
            <Route path="funcionarias" element={<AdminEmployees />} />
            <Route path="pedidos" element={<AdminOrders />} />
            <Route path="pedidos/:id" element={<AdminOrderDetail />} />
            <Route path="tipos-cortina" element={<AdminCurtainTypes />} />
            <Route path="relatorios" element={<AdminReports />} />
          </Route>

          {/* Client routes */}
          <Route path="/meus-pedidos" element={
            <ProtectedRoute role="client"><ClientLayout /></ProtectedRoute>
          }>
            <Route index element={<ClientDashboard />} />
            <Route path="novo" element={<ClientNewOrder />} />
            <Route path=":id" element={<ClientOrderDetail />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
