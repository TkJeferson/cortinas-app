import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api'
import StatusBadge from '../../components/StatusBadge'
import {
  ShoppingBag, Users, UserCog, AlertTriangle,
  TrendingUp, Clock, CheckCircle2, Package
} from 'lucide-react'

const fmt = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0)
const fmtDate = d => d ? new Date(d + 'T00:00:00').toLocaleDateString('pt-BR') : '—'

export default function AdminDashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/reports/dashboard').then(r => setData(r.data)).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="text-center py-16 text-gray-500">Carregando...</div>
  if (!data) return null

  const { stats, recentOrders, upcomingDeadlines } = data

  const cards = [
    { label: 'Pedidos Ativos', value: stats.active_orders, icon: ShoppingBag, color: 'text-blue-600 bg-blue-50' },
    { label: 'Em Produção', value: stats.in_production, icon: Package, color: 'text-purple-600 bg-purple-50' },
    { label: 'Pendentes', value: stats.pending_orders, icon: Clock, color: 'text-yellow-600 bg-yellow-50' },
    { label: 'Atrasados', value: stats.overdue, icon: AlertTriangle, color: 'text-red-600 bg-red-50' },
    { label: 'Total Clientes', value: stats.total_clients, icon: Users, color: 'text-green-600 bg-green-50' },
    { label: 'Funcionárias', value: stats.active_employees, icon: UserCog, color: 'text-rose-600 bg-rose-50' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Visão geral do ateliê</p>
      </div>

      {/* Revenue cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="card bg-gradient-to-br from-rose-500 to-pink-600 text-white border-0">
          <div className="flex items-center gap-3">
            <TrendingUp size={22} />
            <p className="text-sm font-medium opacity-90">Faturamento este mês</p>
          </div>
          <p className="text-3xl font-bold mt-2">{fmt(stats.revenue_this_month)}</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-3 text-gray-500">
            <TrendingUp size={22} />
            <p className="text-sm font-medium">Faturamento mês passado</p>
          </div>
          <p className="text-3xl font-bold mt-2 text-gray-900">{fmt(stats.revenue_last_month)}</p>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card flex items-center gap-3">
            <div className={`p-2 rounded-lg ${color}`}>
              <Icon size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{value}</p>
              <p className="text-xs text-gray-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent orders */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Pedidos Recentes</h2>
            <Link to="/admin/pedidos" className="text-sm text-rose-600 hover:underline">Ver todos</Link>
          </div>
          <div className="space-y-2">
            {recentOrders.length === 0 && (
              <p className="text-sm text-gray-500 py-4 text-center">Nenhum pedido ainda</p>
            )}
            {recentOrders.map(o => (
              <Link key={o.id} to={`/admin/pedidos/${o.id}`}
                className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors border border-gray-100">
                <div>
                  <p className="text-sm font-medium text-gray-900">{o.client_name}</p>
                  <p className="text-xs text-gray-500">Pedido #{o.id} · {fmtDate(o.created_at?.slice(0,10))}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-gray-900">{fmt(o.total_price)}</p>
                  <StatusBadge status={o.status} />
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Upcoming deadlines */}
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Prazos Próximos</h2>
          <div className="space-y-2">
            {upcomingDeadlines.length === 0 && (
              <p className="text-sm text-gray-500 py-4 text-center">Nenhum prazo nos próximos 7 dias</p>
            )}
            {upcomingDeadlines.map(o => {
              const days = Math.ceil((new Date(o.deadline + 'T00:00:00') - new Date()) / 86400000)
              return (
                <Link key={o.id} to={`/admin/pedidos/${o.id}`}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 border border-gray-100">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{o.client_name}</p>
                    <p className="text-xs text-gray-500">Pedido #{o.id}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">{fmtDate(o.deadline)}</p>
                    <span className={`text-xs font-medium ${days <= 1 ? 'text-red-600' : days <= 3 ? 'text-orange-600' : 'text-green-600'}`}>
                      {days === 0 ? 'Hoje!' : days === 1 ? 'Amanhã' : `${days} dias`}
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
