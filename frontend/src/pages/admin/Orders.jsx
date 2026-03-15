import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api'
import StatusBadge from '../../components/StatusBadge'
import { Search, Eye, PlusCircle, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import AdminNewOrderModal from './NewOrderModal'

const fmt = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0)
const fmtDate = d => d ? new Date(d + 'T00:00:00').toLocaleDateString('pt-BR') : '—'

export default function AdminOrders() {
  const [orders, setOrders] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [showNewOrder, setShowNewOrder] = useState(false)

  const load = () => api.get('/orders').then(r => setOrders(r.data))
  useEffect(() => { load() }, [])

  const handleDelete = async (id, e) => {
    e.preventDefault(); e.stopPropagation()
    if (!confirm(`Excluir o pedido #${id} permanentemente?`)) return
    try {
      await api.delete(`/orders/${id}`)
      toast.success('Pedido excluído!')
      load()
    } catch { toast.error('Erro ao excluir') }
  }

  const filtered = orders.filter(o => {
    const matchSearch = o.client_name?.toLowerCase().includes(search.toLowerCase()) ||
      String(o.id).includes(search)
    const matchStatus = !statusFilter || o.status === statusFilter
    return matchSearch && matchStatus
  })

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pedidos</h1>
          <p className="text-gray-500 text-sm mt-0.5">{orders.length} no total</p>
        </div>
        <button onClick={() => setShowNewOrder(true)} className="btn-primary flex items-center gap-2">
          <PlusCircle size={16} /> Novo Pedido
        </button>
      </div>

      <div className="flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input className="input pl-9" placeholder="Buscar cliente ou nº pedido..."
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="input w-auto" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">Todos os status</option>
          <option value="pendente">Pendente</option>
          <option value="em_producao">Em Produção</option>
          <option value="pronto">Pronto</option>
          <option value="entregue">Entregue</option>
          <option value="cancelado">Cancelado</option>
        </select>
      </div>

      {/* Desktop table */}
      <div className="hidden md:block card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              {['#', 'Cliente', 'Status', 'Pagamento', 'Prazo', 'Total', ''].map(h => (
                <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map(o => {
              const isOverdue = o.deadline && new Date(o.deadline + 'T00:00:00') < new Date() && !['entregue','cancelado'].includes(o.status)
              return (
                <tr key={o.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-gray-500">#{o.id}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{o.client_name}</td>
                  <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                  <td className="px-4 py-3"><StatusBadge status={o.payment_status} /></td>
                  <td className={`px-4 py-3 text-sm ${isOverdue ? 'text-red-600 font-medium' : 'text-gray-600'}`}>
                    {fmtDate(o.deadline)}{isOverdue ? ' ⚠️' : ''}
                  </td>
                  <td className="px-4 py-3 font-semibold text-gray-900">{fmt(o.total_price)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Link to={`/admin/pedidos/${o.id}`} className="flex items-center gap-1 text-rose-600 hover:underline text-xs font-medium">
                        <Eye size={14} /> Ver
                      </Link>
                      <button onClick={e => handleDelete(o.id, e)}
                        className="text-gray-300 hover:text-red-500 transition-colors" title="Excluir pedido">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <p className="text-center text-gray-500 py-10">Nenhum pedido encontrado</p>
        )}
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-2">
        {filtered.map(o => (
          <div key={o.id} className="card">
            <div className="flex items-center justify-between mb-2">
              <Link to={`/admin/pedidos/${o.id}`} className="flex-1">
                <span className="font-medium text-gray-900">{o.client_name}</span>
                <span className="text-xs text-gray-400 ml-2">#{o.id}</span>
              </Link>
              <div className="flex items-center gap-3">
                <span className="font-semibold text-gray-900">{fmt(o.total_price)}</span>
                <button onClick={e => handleDelete(o.id, e)} className="text-gray-300 hover:text-red-500">
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
            <Link to={`/admin/pedidos/${o.id}`}>
              <div className="flex gap-2 flex-wrap">
                <StatusBadge status={o.status} />
                <StatusBadge status={o.payment_status} />
                {o.deadline && <span className="badge bg-gray-100 text-gray-600">📅 {fmtDate(o.deadline)}</span>}
              </div>
            </Link>
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="text-center text-gray-500 py-10">Nenhum pedido encontrado</p>
        )}
      </div>

      {showNewOrder && (
        <AdminNewOrderModal onClose={() => setShowNewOrder(false)} onCreated={() => { setShowNewOrder(false); load() }} />
      )}
    </div>
  )
}
