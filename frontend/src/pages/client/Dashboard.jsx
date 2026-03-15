import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api'
import StatusBadge from '../../components/StatusBadge'
import { PlusCircle, ShoppingBag } from 'lucide-react'

const fmt = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0)
const fmtDate = d => d ? new Date(d + 'T00:00:00').toLocaleDateString('pt-BR') : '—'

export default function ClientDashboard() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/orders').then(r => setOrders(r.data)).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="text-center py-16 text-gray-500">Carregando...</div>

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">Meus Pedidos</h2>
        <Link to="/meus-pedidos/novo" className="btn-primary flex items-center gap-2 text-sm">
          <PlusCircle size={15} /> Novo Pedido
        </Link>
      </div>

      {orders.length === 0 && (
        <div className="card text-center py-12">
          <ShoppingBag size={40} className="text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 mb-4">Você ainda não tem pedidos</p>
          <Link to="/meus-pedidos/novo" className="btn-primary inline-flex items-center gap-2">
            <PlusCircle size={15} /> Fazer primeiro pedido
          </Link>
        </div>
      )}

      <div className="space-y-3">
        {orders.map(order => (
          <Link key={order.id} to={`/meus-pedidos/${order.id}`}
            className="card block hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-gray-900">Pedido #{order.id}</span>
                  <StatusBadge status={order.status} />
                  <StatusBadge status={order.payment_status} />
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  Criado em {fmtDate(order.created_at?.slice(0,10))}
                  {order.deadline && ` · Entrega: ${fmtDate(order.deadline)}`}
                </p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-lg font-bold text-gray-900">{fmt(order.total_price)}</p>
                <p className="text-xs text-gray-400">Total</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
