import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../api'
import toast from 'react-hot-toast'
import { Plus, Trash2, ChevronRight } from 'lucide-react'

const fmt = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0)

export default function ClientNewOrder() {
  const navigate = useNavigate()
  const [types, setTypes] = useState([])
  const [items, setItems] = useState([{ curtain_type_id: '', quantity: 1, height: '', width: '' }])
  const [extras, setExtras] = useState([])
  const [deadline, setDeadline] = useState('')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api.get('/curtain-types').then(r => {
      setTypes(r.data)
      if (r.data.length > 0) setItems([{ curtain_type_id: r.data[0].id, quantity: 1, height: '', width: '' }])
    })
  }, [])

  const getType = id => types.find(t => String(t.id) === String(id))

  const FABRIC_ROLL_WIDTH = 3 // largura padrão do rolo em metros

  const calcFabric = item => {
    const type = getType(item.curtain_type_id)
    if (!item.height || !item.width || !type) return 0
    const w     = parseFloat(item.width)
    const h     = parseFloat(item.height)
    const mult  = type.fabric_multiplier ?? 1
    const qty   = parseInt(item.quantity) || 1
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
    return calcFabric(item) * type.price_per_sqm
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
    if (items.some(it => !it.curtain_type_id || !it.height || !it.width)) return toast.error('Preencha todos os campos das cortinas')
    setLoading(true)
    try {
      const res = await api.post('/orders', { items, extras: extras.filter(e => e.name && e.price), deadline: deadline || undefined, notes: notes || undefined })
      toast.success('Pedido criado com sucesso!'); navigate(`/meus-pedidos/${res.data.id}`)
    } catch (err) { toast.error(err.response?.data?.error || 'Erro ao criar pedido') }
    finally { setLoading(false) }
  }

  return (
    <div>
      <h2 className="text-xl font-bold text-gray-900 mb-5">Novo Pedido de Cortinas</h2>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="card space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Cortinas</h3>
            <button type="button" onClick={() => setItems(p => [...p, { curtain_type_id: types[0]?.id || '', quantity: 1, height: '', width: '' }])}
              className="text-sm text-rose-600 hover:underline flex items-center gap-1"><Plus size={14} /> Adicionar cortina</button>
          </div>
          {items.map((item, i) => {
            const type    = getType(item.curtain_type_id)
            const fabric  = calcFabric(item)
            const tiras   = calcTiras(item)
            return (
              <div key={i} className="border border-gray-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-sm text-gray-700">Cortina {i + 1}</p>
                  {items.length > 1 && <button type="button" onClick={() => setItems(p => p.filter((_, idx) => idx !== i))} className="text-red-400 hover:text-red-600 flex items-center gap-1 text-xs"><Trash2 size={13} /> Remover</button>}
                </div>
                <div>
                  <label className="label">Tipo de cortina</label>
                  <select className="input" value={item.curtain_type_id} onChange={e => setItem(i, 'curtain_type_id', e.target.value)}>
                    {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                  {type?.description && <p className="text-xs text-gray-400 mt-1">{type.description}</p>}
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div><label className="label">Quantidade</label><input type="number" min="1" className="input" value={item.quantity} onChange={e => setItem(i, 'quantity', e.target.value)} /></div>
                  <div><label className="label">Altura (metros)</label><input type="number" step="0.01" min="0.1" className="input" placeholder="Ex: 2.50" value={item.height} onChange={e => setItem(i, 'height', e.target.value)} /></div>
                  <div><label className="label">Largura (metros)</label><input type="number" step="0.01" min="0.1" className="input" placeholder="Ex: 3.00" value={item.width} onChange={e => setItem(i, 'width', e.target.value)} /></div>
                </div>
                {item.height && item.width && type && (
                  <div className="bg-rose-50 rounded-lg px-3 py-2 text-sm space-y-0.5">
                    <p className="text-gray-500 text-xs">
                      {tiras} tiras × {item.height}m{parseInt(item.quantity) > 1 ? ` × ${item.quantity}un` : ''} = {fabric.toFixed(2)}m de tecido
                    </p>
                    <p><strong className="text-gray-900">{fmt(calcItemTotal(item))}</strong></p>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Produtos / Serviços extras</h3>
            <button type="button" onClick={() => setExtras(p => [...p, { type: 'produto', name: '', price: '' }])}
              className="text-sm text-rose-600 hover:underline flex items-center gap-1"><Plus size={14} /> Adicionar</button>
          </div>
          {extras.length === 0 && <p className="text-sm text-gray-400">Opcionais: barras, instalação, acessórios...</p>}
          {extras.map((extra, i) => (
            <div key={i} className="flex gap-2 items-end">
              <div className="w-28"><label className="label text-xs">Tipo</label><select className="input text-sm" value={extra.type} onChange={e => setExtra(i, 'type', e.target.value)}><option value="produto">Produto</option><option value="servico">Serviço</option></select></div>
              <div className="flex-1"><label className="label text-xs">Descrição</label><input className="input text-sm" value={extra.name} onChange={e => setExtra(i, 'name', e.target.value)} placeholder="Ex: Barra de alumínio" /></div>
              <div className="w-28"><label className="label text-xs">Preço (R$)</label><input type="number" step="0.01" min="0" className="input text-sm" value={extra.price} onChange={e => setExtra(i, 'price', e.target.value)} /></div>
              <button type="button" onClick={() => setExtras(p => p.filter((_, idx) => idx !== i))} className="text-red-400 hover:text-red-600 mb-2"><Trash2 size={15} /></button>
            </div>
          ))}
        </div>

        <div className="card space-y-3">
          <h3 className="font-semibold text-gray-900">Informações adicionais</h3>
          <div><label className="label">Data desejada para entrega (opcional)</label><input type="date" className="input" value={deadline} onChange={e => setDeadline(e.target.value)} min={new Date().toISOString().slice(0, 10)} /></div>
          <div><label className="label">Observações (opcional)</label><textarea className="input" rows={3} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Cor desejada, ambiente, detalhes especiais..." /></div>
        </div>

        <div className="card bg-gradient-to-r from-rose-500 to-pink-600 text-white border-0">
          <div className="flex items-center justify-between">
            <div><p className="text-sm opacity-90">Total estimado</p><p className="text-3xl font-bold mt-1">{fmt(calcTotal())}</p></div>
            <button type="submit" disabled={loading || calcTotal() === 0}
              className="flex items-center gap-2 bg-white text-rose-600 font-semibold px-5 py-2.5 rounded-lg hover:bg-rose-50 transition-colors disabled:opacity-50">
              {loading ? 'Enviando...' : 'Enviar Pedido'}{!loading && <ChevronRight size={18} />}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
