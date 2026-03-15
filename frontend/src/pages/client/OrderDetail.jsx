import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '../../api'
import StatusBadge from '../../components/StatusBadge'
import { ArrowLeft, Clock, CheckCircle2, Package, Truck } from 'lucide-react'

const fmt = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0)
const fmtDate = d => d ? new Date(d + 'T00:00:00').toLocaleDateString('pt-BR') : '—'

const STATUS_STEPS = [
  { key: 'pendente', label: 'Pedido recebido', icon: Clock },
  { key: 'em_producao', label: 'Em produção', icon: Package },
  { key: 'pronto', label: 'Pronto para entrega', icon: CheckCircle2 },
  { key: 'entregue', label: 'Entregue', icon: Truck },
]

export default function ClientOrderDetail() {
  const { id } = useParams()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get(`/orders/${id}`).then(r => setOrder(r.data)).finally(() => setLoading(false))
  }, [id])

  if (loading) return <div className="text-center py-16 text-gray-500">Carregando...</div>
  if (!order) return <p className="text-center py-10 text-gray-500">Pedido não encontrado</p>

  const currentStepIdx = STATUS_STEPS.findIndex(s => s.key === order.status)
  const isCancelled = order.status === 'cancelado'
  const remaining = order.total_price - order.payment_amount

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link to="/meus-pedidos" className="text-gray-400 hover:text-gray-700">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h2 className="text-xl font-bold text-gray-900">Pedido #{order.id}</h2>
          <p className="text-gray-500 text-sm">Criado em {fmtDate(order.created_at?.slice(0,10))}</p>
        </div>
      </div>

      {/* Status progress */}
      {!isCancelled ? (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Status do Pedido</h3>
          <div className="relative">
            <div className="flex justify-between relative">
              <div className="absolute top-4 left-0 right-0 h-1 bg-gray-200 z-0">
                <div className="h-full bg-rose-500 transition-all duration-500"
                  style={{ width: currentStepIdx >= 0 ? `${(currentStepIdx / (STATUS_STEPS.length - 1)) * 100}%` : '0%' }} />
              </div>
              {STATUS_STEPS.map((step, i) => {
                const Icon = step.icon
                const done = i <= currentStepIdx
                return (
                  <div key={step.key} className="relative z-10 flex flex-col items-center" style={{ width: `${100/STATUS_STEPS.length}%` }}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all
                      ${done ? 'bg-rose-600 border-rose-600 text-white' : 'bg-white border-gray-300 text-gray-400'}`}>
                      <Icon size={14} />
                    </div>
                    <p className={`text-xs text-center mt-2 leading-tight ${done ? 'text-rose-700 font-medium' : 'text-gray-400'}`}>
                      {step.label}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="card bg-red-50 border border-red-200">
          <p className="font-semibold text-red-700">Pedido cancelado</p>
        </div>
      )}

      {/* Financial summary */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-3">Pagamento</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600">Total</span>
            <span className="font-semibold">{fmt(order.total_price)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Pago</span>
            <span className="font-semibold text-green-600">{fmt(order.payment_amount)}</span>
          </div>
          {remaining > 0 && (
            <div className="flex justify-between border-t pt-2">
              <span className="text-gray-600">Saldo restante</span>
              <span className="font-bold text-red-600">{fmt(remaining)}</span>
            </div>
          )}
        </div>
        <div className="flex gap-2 mt-3 flex-wrap">
          <StatusBadge status={order.payment_status} />
          {order.deadline && <span className="badge bg-gray-100 text-gray-600">📅 Entrega: {fmtDate(order.deadline)}</span>}
        </div>
      </div>

      {/* Items */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-3">Itens do Pedido</h3>
        <div className="space-y-2">
          {order.items?.map(item => (
            <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg text-sm">
              <div>
                <p className="font-medium text-gray-900">{item.curtain_type_name}</p>
                <p className="text-gray-500 text-xs">
                  {item.quantity}× · {item.height}m × {item.width}m · {(item.height * item.width * item.quantity).toFixed(2)}m²
                </p>
              </div>
              <span className="font-semibold text-gray-900">{fmt(item.subtotal)}</span>
            </div>
          ))}
          {order.extras?.map(extra => (
            <div key={extra.id} className="flex items-center justify-between p-3 bg-blue-50 rounded-lg text-sm">
              <div>
                <p className="font-medium text-gray-900">{extra.name}</p>
                <p className="text-xs text-blue-600">{extra.type === 'produto' ? 'Produto' : 'Serviço'}</p>
              </div>
              <span className="font-semibold text-gray-900">{fmt(extra.price)}</span>
            </div>
          ))}
          <div className="flex justify-end pt-2 border-t">
            <span className="font-bold text-gray-900">Total: {fmt(order.total_price)}</span>
          </div>
        </div>
      </div>

      {order.notes && (
        <div className="card bg-yellow-50 border border-yellow-100">
          <p className="text-xs font-medium text-gray-500 mb-1">Observações</p>
          <p className="text-sm text-gray-700">{order.notes}</p>
        </div>
      )}
    </div>
  )
}
