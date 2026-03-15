import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '../../api'
import toast from 'react-hot-toast'
import StatusBadge from '../../components/StatusBadge'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, UserCog, Save, Plus, Trash2 } from 'lucide-react'

const fmt = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0)
const fmtDate = d => d ? new Date(d + 'T00:00:00').toLocaleDateString('pt-BR') : '—'

export default function AdminOrderDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [order, setOrder] = useState(null)
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editForm, setEditForm] = useState({})
  const [assignForm, setAssignForm] = useState({ employee_id: '', meters_worked: '' })

  const load = () => {
    Promise.all([api.get(`/orders/${id}`), api.get('/employees')]).then(([o, e]) => {
      setOrder(o.data)
      setEmployees(e.data)
      setEditForm({
        status: o.data.status,
        deadline: o.data.deadline?.slice(0, 10) || '',
        payment_status: o.data.payment_status,
        payment_amount: String(o.data.payment_amount || 0),
        notes: o.data.notes || ''
      })
    }).finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [id])

  const handleSave = async () => {
    setSaving(true)
    try {
      await api.put(`/orders/${id}`, editForm)
      toast.success('Pedido atualizado!')
      load()
    } catch { toast.error('Erro ao salvar') }
    finally { setSaving(false) }
  }

  const handleAssign = async e => {
    e.preventDefault()
    if (!assignForm.employee_id || !assignForm.meters_worked) return toast.error('Preencha todos os campos')
    try {
      const r = await api.post(`/orders/${id}/assign`, assignForm)
      toast.success(`Atribuído! Valor: ${fmt(r.data.amount_earned)}`)
      setAssignForm({ employee_id: '', meters_worked: '' })
      load()
    } catch { toast.error('Erro ao atribuir') }
  }

  const handleDelete = async () => {
    if (!confirm(`Excluir o pedido #${id} permanentemente? Esta ação não pode ser desfeita.`)) return
    try {
      await api.delete(`/orders/${id}`)
      toast.success('Pedido excluído!')
      navigate('/admin/pedidos')
    } catch { toast.error('Erro ao excluir pedido') }
  }

  const handleRemoveAssign = async empId => {
    if (!confirm('Remover esta funcionária do pedido?')) return
    await api.delete(`/orders/${id}/assign/${empId}`)
    toast.success('Removida')
    load()
  }

  if (loading) return <div className="text-center py-16 text-gray-500">Carregando...</div>
  if (!order) return null

  const remainingPayment = order.total_price - order.payment_amount

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/admin/pedidos" className="text-gray-400 hover:text-gray-700">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Pedido #{order.id}</h1>
            <p className="text-gray-500 text-sm">{order.client_name} · {fmtDate(order.created_at?.slice(0,10))}</p>
          </div>
        </div>
        <button onClick={handleDelete}
          className="flex items-center gap-1.5 text-sm text-red-500 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors border border-red-200">
          <Trash2 size={15} /> Excluir pedido
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Edit form */}
        <div className="card space-y-4">
          <h2 className="font-semibold text-gray-900">Atualizar Pedido</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Status</label>
              <select className="input" value={editForm.status} onChange={e => setEditForm(p => ({...p, status: e.target.value}))}>
                <option value="pendente">Pendente</option>
                <option value="em_producao">Em Produção</option>
                <option value="pronto">Pronto</option>
                <option value="entregue">Entregue</option>
                <option value="cancelado">Cancelado</option>
              </select>
            </div>
            <div>
              <label className="label">Prazo</label>
              <input type="date" className="input" value={editForm.deadline}
                onChange={e => setEditForm(p => ({...p, deadline: e.target.value}))} />
            </div>
            <div>
              <label className="label">Pagamento</label>
              <select className="input" value={editForm.payment_status} onChange={e => setEditForm(p => ({...p, payment_status: e.target.value}))}>
                <option value="nao_pago">Não pago</option>
                <option value="parcial">Sinal pago</option>
                <option value="pago">Pago</option>
              </select>
            </div>
            <div>
              <label className="label">Valor pago (R$)</label>
              <input type="number" step="0.01" min="0" className="input"
                value={editForm.payment_amount}
                onChange={e => setEditForm(p => ({...p, payment_amount: e.target.value}))} />
            </div>
          </div>
          <div>
            <label className="label">Observações</label>
            <textarea className="input" rows={2} value={editForm.notes}
              onChange={e => setEditForm(p => ({...p, notes: e.target.value}))} />
          </div>
          <button onClick={handleSave} disabled={saving} className="btn-primary w-full flex items-center justify-center gap-2">
            <Save size={16} /> {saving ? 'Salvando...' : 'Salvar alterações'}
          </button>
        </div>

        {/* Summary */}
        <div className="card space-y-3">
          <h2 className="font-semibold text-gray-900">Resumo Financeiro</h2>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Total do pedido</span>
              <span className="font-semibold">{fmt(order.total_price)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Valor recebido</span>
              <span className="font-semibold text-green-600">{fmt(order.payment_amount)}</span>
            </div>
            <div className="flex justify-between text-sm border-t pt-2">
              <span className="text-gray-600">Saldo restante</span>
              <span className={`font-bold ${remainingPayment > 0 ? 'text-red-600' : 'text-green-600'}`}>
                {fmt(remainingPayment)}
              </span>
            </div>
          </div>
          <div className="flex gap-2 pt-1 flex-wrap">
            <StatusBadge status={order.status} />
            <StatusBadge status={order.payment_status} />
          </div>
          {order.notes && (
            <div className="bg-yellow-50 rounded-lg p-3 text-sm text-gray-700">
              <p className="font-medium text-xs text-gray-500 mb-1">Observações</p>
              {order.notes}
            </div>
          )}
        </div>
      </div>

      {/* Curtain items */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-3">Itens do Pedido</h2>
        <div className="space-y-2">
          {order.items?.map((item, i) => (
            <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg text-sm">
              <div>
                <p className="font-medium text-gray-900">{item.curtain_type_name}</p>
                <p className="text-gray-500 text-xs">
                  {item.quantity}× · {item.height}m alt × {item.width}m larg · {(item.height * item.width).toFixed(2)}m²/un
                </p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-gray-900">{fmt(item.subtotal)}</p>
                <p className="text-xs text-gray-500">{fmt(item.price_per_sqm)}/m²</p>
              </div>
            </div>
          ))}
          {order.extras?.map(extra => (
            <div key={extra.id} className="flex items-center justify-between p-3 bg-blue-50 rounded-lg text-sm">
              <div>
                <p className="font-medium text-gray-900">{extra.name}</p>
                <p className="text-xs text-blue-600">{extra.type === 'produto' ? 'Produto' : 'Serviço'}</p>
              </div>
              <p className="font-semibold text-gray-900">{fmt(extra.price)}</p>
            </div>
          ))}
        </div>
        <div className="flex justify-end mt-3 pt-3 border-t">
          <span className="font-bold text-lg text-gray-900">Total: {fmt(order.total_price)}</span>
        </div>
      </div>

      {/* Assignments */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <UserCog size={18} className="text-gray-600" />
          <h2 className="font-semibold text-gray-900">Funcionárias no Pedido</h2>
        </div>

        {/* Current assignments */}
        {order.assignments?.length > 0 && (
          <div className="space-y-2 mb-4">
            {order.assignments.map(a => (
              <div key={a.id} className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                <div>
                  <p className="font-medium text-sm text-gray-900">{a.employee_name}</p>
                  <p className="text-xs text-gray-500">
                    {a.role_type === 'costureira' ? 'Costureira' : 'Auxiliar'} · {a.meters_worked}m²
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-purple-700 text-sm">{fmt(a.amount_earned)}</span>
                  <button onClick={() => handleRemoveAssign(a.employee_id)}
                    className="text-red-400 hover:text-red-600"><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
            <div className="flex justify-between text-sm font-semibold pt-2 border-t">
              <span className="text-gray-600">Total a pagar funcionárias</span>
              <span className="text-purple-700">{fmt(order.assignments.reduce((s, a) => s + a.amount_earned, 0))}</span>
            </div>
          </div>
        )}

        {/* Add assignment */}
        <form onSubmit={handleAssign} className="flex gap-2 flex-wrap items-end">
          <div className="flex-1 min-w-40">
            <label className="label text-xs">Funcionária</label>
            <select className="input text-sm" value={assignForm.employee_id}
              onChange={e => setAssignForm(p => ({...p, employee_id: e.target.value}))}>
              <option value="">Selecione...</option>
              {employees.map(e => (
                <option key={e.id} value={e.id}>{e.name} ({e.role_type === 'costureira' ? 'Costureira' : 'Auxiliar'} – {fmt(e.rate_per_meter)}/m²)</option>
              ))}
            </select>
          </div>
          <div className="w-36">
            <label className="label text-xs">Metros trabalhados</label>
            <input type="number" step="0.01" min="0" className="input text-sm"
              value={assignForm.meters_worked}
              onChange={e => setAssignForm(p => ({...p, meters_worked: e.target.value}))}
              placeholder="Ex: 7.5" />
          </div>
          <button type="submit" className="btn-primary flex items-center gap-1 text-sm px-3 py-2">
            <Plus size={15} /> Atribuir
          </button>
        </form>
      </div>
    </div>
  )
}
