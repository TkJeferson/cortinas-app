import { useEffect, useState } from 'react'
import api from '../../api'
import toast from 'react-hot-toast'
import { Plus, Trash2, X } from 'lucide-react'

const fmt = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0)

export default function AdminNewOrderModal({ onClose, onCreated }) {
  const [clients, setClients] = useState([])
  const [types, setTypes] = useState([])
  const [form, setForm] = useState({ client_id: '', deadline: '', notes: '' })
  const [items, setItems] = useState([])
  const [extras, setExtras] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    Promise.all([api.get('/clients'), api.get('/curtain-types')]).then(([c, t]) => {
      setClients(c.data); setTypes(t.data)
      if (t.data.length > 0) setItems([{ curtain_type_id: t.data[0].id, quantity: 1, height: '', width: '' }])
    })
  }, [])

  const getType = id => types.find(t => String(t.id) === String(id))

  const FABRIC_ROLL_WIDTH = 3 // largura padrão do rolo em metros

  const calcItemFabric = item => {
    const type = getType(item.curtain_type_id)
    if (!item.height || !item.width || !type) return 0
    const w    = parseFloat(item.width)
    const h    = parseFloat(item.height)
    const mult = type.fabric_multiplier ?? 1
    const qty  = parseInt(item.quantity) || 1
    const tiras = Math.ceil((w * mult) / FABRIC_ROLL_WIDTH)
    return tiras * h * qty
  }

  const calcTiras = item => {
    const type = getType(item.curtain_type_id)
    if (!item.width || !type) return 0
    return Math.ceil((parseFloat(item.width) * (type.fabric_multiplier ?? 1)) / FABRIC_ROLL_WIDTH)
  }

  const calcItemTotal = item => {
    const type = getType(item.curtain_type_id)
    if (!type) return 0
    return calcItemFabric(item) * type.price_per_sqm
  }

  const calcTotal = () => {
    const iTotal = items.reduce((s, it) => s + calcItemTotal(it), 0)
    const eTotal = extras.reduce((s, e) => s + (parseFloat(e.price) || 0), 0)
    return iTotal + eTotal
  }

  const setItem = (i, k, v) => setItems(prev => prev.map((it, idx) => idx === i ? { ...it, [k]: v } : it))
  const setExtra = (i, k, v) => setExtras(prev => prev.map((it, idx) => idx === i ? { ...it, [k]: v } : it))

  const handleSubmit = async e => {
    e.preventDefault()
    if (!form.client_id) return toast.error('Selecione um cliente')
    if (items.some(it => !it.height || !it.width)) return toast.error('Preencha altura e largura de todas as cortinas')
    setLoading(true)
    try {
      await api.post('/orders', { ...form, items, extras: extras.filter(e => e.name && e.price) })
      toast.success('Pedido criado!'); onCreated()
    } catch (err) { toast.error(err.response?.data?.error || 'Erro ao criar pedido') }
    finally { setLoading(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl my-4 p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-gray-900">Novo Pedido</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg"><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Client & deadline */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label">Cliente *</label>
              <select className="input" value={form.client_id} onChange={e => setForm(p => ({...p, client_id: e.target.value}))} required>
                <option value="">Selecione...</option>
                {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Prazo de entrega</label>
              <input type="date" className="input" value={form.deadline} onChange={e => setForm(p => ({...p, deadline: e.target.value}))} />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="label mb-0">Cortinas *</label>
              <button type="button" onClick={() => setItems(p => [...p, { curtain_type_id: types[0]?.id || '', quantity: 1, height: '', width: '' }])}
                className="text-sm text-rose-600 hover:underline flex items-center gap-1"><Plus size={14} /> Adicionar cortina</button>
            </div>
            <div className="space-y-3">
              {items.map((item, i) => {
                const type    = getType(item.curtain_type_id)
                const fabric  = calcItemFabric(item)
                const subtotal = calcItemTotal(item)
                const tiras   = calcTiras(item)
                return (
                  <div key={i} className="border border-gray-200 rounded-lg p-3 space-y-2 bg-gray-50">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-700">Cortina {i + 1}</span>
                      {items.length > 1 && <button type="button" onClick={() => setItems(p => p.filter((_, idx) => idx !== i))} className="text-red-400 hover:text-red-600"><Trash2 size={15} /></button>}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div className="col-span-2">
                        <label className="label text-xs">Tipo</label>
                        <select className="input text-sm" value={item.curtain_type_id} onChange={e => setItem(i, 'curtain_type_id', e.target.value)}>
                          {types.map(t => <option key={t.id} value={t.id}>{t.name} – ×{t.fabric_multiplier} – {fmt(t.price_per_sqm)}/m tecido</option>)}
                        </select>
                      </div>
                      <div><label className="label text-xs">Qtd</label><input type="number" min="1" className="input text-sm" value={item.quantity} onChange={e => setItem(i, 'quantity', e.target.value)} /></div>
                      <div><label className="label text-xs">Altura (m)</label><input type="number" step="0.01" min="0" className="input text-sm" value={item.height} onChange={e => setItem(i, 'height', e.target.value)} placeholder="2.50" /></div>
                      <div><label className="label text-xs">Largura (m)</label><input type="number" step="0.01" min="0" className="input text-sm" value={item.width} onChange={e => setItem(i, 'width', e.target.value)} placeholder="3.00" /></div>
                    </div>
                    {item.height && item.width && type && (
                      <div className="bg-white rounded p-2 text-xs text-gray-600 border border-gray-200 space-y-0.5">
                        <div>
                          ⌈{item.width}m × {type.fabric_multiplier} ÷ 3m⌉ = <strong className="text-purple-700">{tiras} tiras</strong>
                          {' × '}{item.height}m{parseInt(item.quantity) > 1 ? ` × ${item.quantity}un` : ''} = <strong className="text-purple-700">{fabric.toFixed(2)}m de tecido costurado</strong>
                        </div>
                        <div>→ <strong className="text-rose-600">{fmt(subtotal)}</strong></div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="label mb-0">Produtos / Serviços extras</label>
              <button type="button" onClick={() => setExtras(p => [...p, { type: 'produto', name: '', price: '' }])}
                className="text-sm text-rose-600 hover:underline flex items-center gap-1"><Plus size={14} /> Adicionar</button>
            </div>
            {extras.length === 0 && <p className="text-xs text-gray-400">Nenhum extra (ex: barras, instalação)</p>}
            {extras.map((extra, i) => (
              <div key={i} className="flex gap-2 items-end mt-2">
                <div className="w-28"><label className="label text-xs">Tipo</label><select className="input text-sm" value={extra.type} onChange={e => setExtra(i, 'type', e.target.value)}><option value="produto">Produto</option><option value="servico">Serviço</option></select></div>
                <div className="flex-1"><label className="label text-xs">Nome</label><input className="input text-sm" value={extra.name} onChange={e => setExtra(i, 'name', e.target.value)} placeholder="Ex: Barra de cortina" /></div>
                <div className="w-28"><label className="label text-xs">Preço (R$)</label><input type="number" step="0.01" min="0" className="input text-sm" value={extra.price} onChange={e => setExtra(i, 'price', e.target.value)} /></div>
                <button type="button" onClick={() => setExtras(p => p.filter((_, idx) => idx !== i))} className="text-red-400 hover:text-red-600 mb-2"><Trash2 size={15} /></button>
              </div>
            ))}
          </div>

          <div><label className="label">Observações</label><textarea className="input" rows={2} value={form.notes} onChange={e => setForm(p => ({...p, notes: e.target.value}))} /></div>

          <div className="bg-rose-50 rounded-lg p-4 flex items-center justify-between">
            <span className="font-medium text-gray-900">Total estimado</span>
            <span className="text-2xl font-bold text-rose-600">{fmt(calcTotal())}</span>
          </div>

          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancelar</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1">{loading ? 'Criando...' : 'Criar Pedido'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
