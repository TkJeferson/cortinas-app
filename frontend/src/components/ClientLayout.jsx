import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { ShoppingBag, PlusCircle, LogOut } from 'lucide-react'

export default function ClientLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">🧵</span>
            <span className="font-bold text-gray-900">Ateliê Cortinas</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-600 hidden sm:block">Olá, {user?.name?.split(' ')[0]}</span>
            <button onClick={handleLogout}
              className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-red-600 transition-colors">
              <LogOut size={15} /> <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-6">
        <nav className="flex gap-2 mb-6">
          <NavLink to="/meus-pedidos" end
            className={({ isActive }) =>
              `flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors
              ${isActive ? 'bg-rose-600 text-white' : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'}`
            }>
            <ShoppingBag size={16} /> Meus Pedidos
          </NavLink>
          <NavLink to="/meus-pedidos/novo"
            className={({ isActive }) =>
              `flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors
              ${isActive ? 'bg-rose-600 text-white' : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'}`
            }>
            <PlusCircle size={16} /> Novo Pedido
          </NavLink>
        </nav>
        <Outlet />
      </div>
    </div>
  )
}
