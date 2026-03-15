import { useEffect, useState } from 'react'
import api from '../../api'
import toast from 'react-hot-toast'
import { UserPlus, Scissors, DollarSign } from 'lucide-react'

const fmt = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0)

export default function AdminEmployees() {
  const [employees, setEmployees] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role_type: 'costureira', rate_per_meter: '' })
  const [loading, setLoading] = useState(false)

  const load = () => api.get('/employees').then(r => setEmployees(r.data))
  useEffect(() => { load() }, [])

  const openCreate = () => {
    setEditItem(null)
    setForm({ name: '', email: '', phone: '', password: '', role_type: 'costureira', rate_per_meter: '' })
    setShowModal(true)
  }

  const openEdit = emp => {
    setEditItem(emp)
    setForm({ name: emp.name, email: emp.email, phone: emp.phone || '', password: '', role_type: emp.role_type, rate_per_meter: String(emp.rate_per_meter) })
    setShowModal(true)
  }

  const handleSave = async e => {
    e.preventDefault(); setLoading(true)
    try {
      if (editItem) {
        await api.put(`/employees/${editItem.id}`, { name: form.name, phone: form.phone, role_type: form.role_type, rate_per_meter: form.rate_per_meter })
        toast.success('Funcionária atualizada!')
      } else {
        await api.post('/employees', form)
        toast.success('Funcionária cadastrada!')
      }
      setShowModal(false); load()
    } catch (err) { toast.error(err.response?.data?.error || 'Erro ao salvar') }
    finally { setLoading(false) }
  }

  const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }))

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Funcionárias</h1>
          <p className="text-gray-500 text-sm mt-0.5">{employees.length} cadastradas</p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2">
          <UserPlus size={16} /> Nova Funcionária
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {employees.map(emp => (
          <div key={emp.id} className="card space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-700 font-bold">
                  {emp.name[0].toUpperCase()}
                </div>
                <div>
                  <p className="font-medium text-gray-900">{emp.name}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium
                    ${emp.role_type === 'costureira' ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'}`}>
                    {emp.role_type === 'costureira' ? 'Costureira' : 'Auxiliar de Costura'}
                  </span>
                </div>
              </div>
              <button onClick={() => openEdit(emp)} className="text-xs text-gray-500 hover:text-gray-900 px-2 py-1 border rounded-lg hover:bg-gray-50">
                Editar
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray-100">
              <div>
                <p className="text-xs text-gray-500 flex items-center gap-1"><DollarSign size={11} />Por metro</p>
                <p className="text-sm font-semibold text-gray-900">{fmt(emp.rate_per_meter)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 flex items-center gap-1"><Scissors size={11} />Pedidos</p>
                <p className="text-sm font-semibold text-gray-900">{emp.orders_worked}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Total ganho</p>
                <p className="text-sm font-semibold text-green-700">{fmt(emp.total_earned)}</p>
              </div>
            </div>
          </div>
        ))}
        {employees.length === 0 && (
          <p className="col-span-2 text-center text-gray-500 py-10">Nenhuma funcionária cadastrada</p>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">
              {editItem ? 'Editar Funcionária' : 'Nova Funcionária'}
            </h2>
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="label">Nome</label>
                <input className="input" value={form.name} onChange={set('name')} required />
              </div>
              {!editItem && <>
                <div>
                  <label className="label">Email</label>
                  <input type="email" className="input" value={form.email} onChange={set('email')} required />
                </div>
                <div>
                  <label className="label">Senha inicial</label>
                  <input type="password" className="input" value={form.password} onChange={set('password')} required minLength={6} />
                </div>
              </>}
              <div>
                <label className="label">Telefone</label>
                <input className="input" value={form.phone} onChange={set('phone')} />
              </div>
              <div>
                <label className="label">Cargo</label>
                <select className="input" value={form.role_type} onChange={set('role_type')}>
                  <option value="costureira">Costureira</option>
                  <option value="auxiliar">Auxiliar de Costura</option>
                </select>
              </div>
              <div>
                <label className="label">Valor por metro de tecido (R$)</label>
                <input type="number" step="0.01" min="0" className="input" placeholder="Ex: 8.50" value={form.rate_per_meter} onChange={set('rate_per_meter')} required />
                <p className="text-xs text-gray-400 mt-1">Valor pago à funcionária por cada metro de tecido costurado</p>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancelar</button>
                <button type="submit" disabled={loading} className="btn-primary flex-1">{loading ? 'Salvando...' : 'Salvar'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
