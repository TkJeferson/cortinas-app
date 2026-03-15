import { useEffect, useState } from 'react'
import api from '../../api'
import toast from 'react-hot-toast'
import { UserPlus, Search, Phone, Mail, ShoppingBag, Pencil } from 'lucide-react'

export default function AdminClients() {
  const [clients, setClients] = useState([])
  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [createForm, setCreateForm] = useState({ name: '', email: '', phone: '', password: '' })
  const [editForm, setEditForm] = useState({ name: '', email: '', phone: '', active: 1 })
  const [loading, setLoading] = useState(false)

  const load = () => api.get('/clients').then(r => setClients(r.data))
  useEffect(() => { load() }, [])

  const filtered = clients.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.email.toLowerCase().includes(search.toLowerCase())
  )

  const openEdit = c => {
    setEditItem(c)
    setEditForm({ name: c.name, email: c.email, phone: c.phone || '', active: c.active })
  }

  const handleCreate = async e => {
    e.preventDefault(); setLoading(true)
    try {
      await api.post('/clients', createForm); toast.success('Cliente cadastrado!')
      setShowCreate(false); setCreateForm({ name: '', email: '', phone: '', password: '' }); load()
    } catch (err) { toast.error(err.response?.data?.error || 'Erro ao cadastrar') }
    finally { setLoading(false) }
  }

  const handleEdit = async e => {
    e.preventDefault(); setLoading(true)
    try {
      await api.put(`/clients/${editItem.id}`, editForm); toast.success('Cliente atualizado!')
      setEditItem(null); load()
    } catch (err) { toast.error(err.response?.data?.error || 'Erro ao atualizar') }
    finally { setLoading(false) }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold text-gray-900">Clientes</h1><p className="text-gray-500 text-sm mt-0.5">{clients.length} cadastrados</p></div>
        <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2"><UserPlus size={16} /> Novo Cliente</button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
        <input className="input pl-9" placeholder="Buscar por nome ou email..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <div className="space-y-2">
        {filtered.map(c => (
          <div key={c.id} className="card flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center text-rose-700 font-bold flex-shrink-0">{c.name[0].toUpperCase()}</div>
              <div className="min-w-0">
                <p className="font-medium text-gray-900 truncate">{c.name}{!c.active && <span className="ml-2 text-xs text-red-500">(Inativo)</span>}</p>
                <div className="flex items-center gap-3 text-xs text-gray-500 mt-0.5">
                  <span className="flex items-center gap-1"><Mail size={11} />{c.email}</span>
                  {c.phone && <span className="flex items-center gap-1"><Phone size={11} />{c.phone}</span>}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 flex-shrink-0">
              <div className="text-sm text-gray-600 flex items-center gap-1"><ShoppingBag size={14} />{c.total_orders}</div>
              <button onClick={() => openEdit(c)} className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg"><Pencil size={15} /></button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && <p className="text-center text-gray-500 py-10">Nenhum cliente encontrado</p>}
      </div>

      {/* Criar Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Novo Cliente</h2>
            <form onSubmit={handleCreate} className="space-y-3">
              <div><label className="label">Nome</label><input className="input" value={createForm.name} onChange={e => setCreateForm(p => ({...p, name: e.target.value}))} required /></div>
              <div><label className="label">Email</label><input type="email" className="input" value={createForm.email} onChange={e => setCreateForm(p => ({...p, email: e.target.value}))} required /></div>
              <div><label className="label">Telefone</label><input className="input" value={createForm.phone} onChange={e => setCreateForm(p => ({...p, phone: e.target.value}))} /></div>
              <div><label className="label">Senha inicial</label><input type="password" className="input" value={createForm.password} onChange={e => setCreateForm(p => ({...p, password: e.target.value}))} required minLength={6} /></div>
              <div className="flex gap-2 pt-2"><button type="button" onClick={() => setShowCreate(false)} className="btn-secondary flex-1">Cancelar</button><button type="submit" disabled={loading} className="btn-primary flex-1">{loading ? 'Salvando...' : 'Cadastrar'}</button></div>
            </form>
          </div>
        </div>
      )}

      {/* Editar Modal */}
      {editItem && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Editar Cliente</h2>
            <form onSubmit={handleEdit} className="space-y-3">
              <div><label className="label">Nome</label><input className="input" value={editForm.name} onChange={e => setEditForm(p => ({...p, name: e.target.value}))} required /></div>
              <div><label className="label">Email</label><input type="email" className="input" value={editForm.email} onChange={e => setEditForm(p => ({...p, email: e.target.value}))} required /></div>
              <div><label className="label">Telefone</label><input className="input" value={editForm.phone} onChange={e => setEditForm(p => ({...p, phone: e.target.value}))} /></div>
              <div className="flex items-center gap-2"><input type="checkbox" id="active" checked={!!editForm.active} onChange={e => setEditForm(p => ({...p, active: e.target.checked ? 1 : 0}))} /><label htmlFor="active" className="text-sm text-gray-700">Cliente ativo</label></div>
              <div className="flex gap-2 pt-2"><button type="button" onClick={() => setEditItem(null)} className="btn-secondary flex-1">Cancelar</button><button type="submit" disabled={loading} className="btn-primary flex-1">{loading ? 'Salvando...' : 'Salvar'}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
