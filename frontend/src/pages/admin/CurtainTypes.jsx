import { useEffect, useState } from 'react'
import api from '../../api'
import toast from 'react-hot-toast'
import { Scissors, Plus, Pencil, Trash2, Info } from 'lucide-react'

const fmt = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0)

export default function AdminCurtainTypes() {
  const [types, setTypes] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [form, setForm] = useState({ name: '', price_per_sqm: '', fabric_multiplier: '2.5', description: '' })
  const [loading, setLoading] = useState(false)

  const load = () => api.get('/curtain-types').then(r => setTypes(r.data))
  useEffect(() => { load() }, [])

  const openCreate = () => { setEditItem(null); setForm({ name: '', price_per_sqm: '', fabric_multiplier: '2.5', description: '' }); setShowModal(true) }
  const openEdit = t => { setEditItem(t); setForm({ name: t.name, price_per_sqm: String(t.price_per_sqm), fabric_multiplier: String(t.fabric_multiplier ?? 2.5), description: t.description || '' }); setShowModal(true) }

  const handleSave = async e => {
    e.preventDefault(); setLoading(true)
    try {
      if (editItem) { await api.put(`/curtain-types/${editItem.id}`, form); toast.success('Tipo atualizado!') }
      else { await api.post('/curtain-types', form); toast.success('Tipo cadastrado!') }
      setShowModal(false); load()
    } catch (err) { toast.error(err.response?.data?.error || 'Erro ao salvar') }
    finally { setLoading(false) }
  }

  const handleDelete = async id => {
    if (!confirm('Desativar este tipo de cortina?')) return
    await api.delete(`/curtain-types/${id}`); toast.success('Tipo desativado'); load()
  }

  const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }))

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold text-gray-900">Tipos de Cortina</h1><p className="text-gray-500 text-sm mt-0.5">Preço por metro de tecido costurado</p></div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2"><Plus size={16} /> Novo Tipo</button>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800 flex gap-2">
        <Info size={16} className="flex-shrink-0 mt-0.5" />
        <div><strong>Como o cálculo funciona:</strong> metros de tecido = largura × altura × multiplicador × quantidade<br/><span className="text-blue-600">Ex: Prega 3m larg × 2,5m alt × 2,5 = <strong>18,75m de tecido</strong> costurado</span></div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {types.map(t => (
          <div key={t.id} className="card">
            <div className="flex items-start justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-rose-50 rounded-lg"><Scissors size={16} className="text-rose-600" /></div>
                <div><p className="font-semibold text-gray-900">{t.name}</p>{t.description && <p className="text-xs text-gray-400">{t.description}</p>}</div>
              </div>
              <div className="flex gap-1 flex-shrink-0">
                <button onClick={() => openEdit(t)} className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg"><Pencil size={14} /></button>
                <button onClick={() => handleDelete(t.id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"><Trash2 size={14} /></button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-gray-100">
              <div><p className="text-xs text-gray-400">Preço/metro tecido</p><p className="text-xl font-bold text-rose-600">{fmt(t.price_per_sqm)}</p></div>
              <div><p className="text-xs text-gray-400">Multiplicador</p><p className="text-xl font-bold text-purple-600">×{Number(t.fabric_multiplier ?? 1).toFixed(1)}</p><p className="text-xs text-gray-400">{t.fabric_multiplier}m tecido/m cortina</p></div>
            </div>
          </div>
        ))}
        {types.length === 0 && <p className="col-span-3 text-center text-gray-500 py-10">Nenhum tipo cadastrado</p>}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">{editItem ? 'Editar Tipo' : 'Novo Tipo de Cortina'}</h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div><label className="label">Nome</label><input className="input" value={form.name} onChange={set('name')} required placeholder="Ex: Prega simples" /></div>
              <div>
                <label className="label">Multiplicador de tecido</label>
                <input type="number" step="0.1" min="0.5" max="10" className="input" value={form.fabric_multiplier} onChange={set('fabric_multiplier')} required />
                <p className="text-xs text-gray-400 mt-1">Metros de tecido por metro de cortina finalizada.<br/><strong>Prega simples = 2,5 · Prega dupla = 3,0 · Rolo = 1,1 · Voil = 3,0</strong></p>
              </div>
              <div><label className="label">Preço por metro de tecido (R$)</label><input type="number" step="0.01" min="0" className="input" value={form.price_per_sqm} onChange={set('price_per_sqm')} required placeholder="Ex: 35.00" /></div>
              <div><label className="label">Descrição (opcional)</label><input className="input" value={form.description} onChange={set('description')} /></div>
              <div className="flex gap-2 pt-1">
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
