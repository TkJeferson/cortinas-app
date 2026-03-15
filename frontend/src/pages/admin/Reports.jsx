import { useEffect, useState } from 'react'
import api from '../../api'
import StatusBadge from '../../components/StatusBadge'
import { BarChart3, TrendingUp, Users, AlertCircle } from 'lucide-react'

const fmt = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0)
const fmtDate = d => d ? new Date(d + 'T00:00:00').toLocaleDateString('pt-BR') : '—'

export default function AdminReports() {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    api.get(`/reports/monthly?year=${year}&month=${month}`)
      .then(r => setData(r.data))
      .finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [year, month])

  const months = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']
  const years = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Relatórios</h1>
          <p className="text-gray-500 text-sm">Resumo mensal do ateliê</p>
        </div>
        <div className="flex gap-2">
          <select className="input w-auto" value={month} onChange={e => setMonth(Number(e.target.value))}>
            {months.map((m, i) => <option key={i+1} value={i+1}>{m}</option>)}
          </select>
          <select className="input w-auto" value={year} onChange={e => setYear(Number(e.target.value))}>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {loading && <div className="text-center py-16 text-gray-500">Carregando...</div>}

      {!loading && data && <>
        {/* Upcoming deadlines */}
        {data.upcoming?.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <AlertCircle size={18} className="text-amber-600" />
              <h2 className="font-semibold text-amber-800">Prazos nos próximos 7 dias</h2>
            </div>
            <div className="space-y-2">
              {data.upcoming.map(o => (
                <div key={o.id} className="flex items-center justify-between text-sm bg-white rounded-lg px-3 py-2 border border-amber-100">
                  <span className="font-medium">{o.client_name} <span className="text-gray-400 font-normal">(#{o.id})</span></span>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={o.status} />
                    <span className="text-amber-700 font-medium">{fmtDate(o.deadline)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Summary cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Faturamento', value: fmt(data.summary.total_revenue), sub: `${data.summary.total_orders} pedido(s)`, color: 'text-rose-600' },
            { label: 'Recebido', value: fmt(data.summary.total_received), sub: `A receber: ${fmt(data.summary.total_pending_payment)}`, color: 'text-green-600' },
            { label: 'Entregues', value: data.summary.delivered, sub: `Em produção: ${data.summary.in_production}`, color: 'text-blue-600' },
            { label: 'Pendentes', value: data.summary.pending, sub: 'Pedidos novos', color: 'text-yellow-600' },
          ].map(c => (
            <div key={c.label} className="card">
              <p className="text-xs text-gray-500 mb-1">{c.label}</p>
              <p className={`text-2xl font-bold ${c.color}`}>{c.value}</p>
              <p className="text-xs text-gray-400 mt-0.5">{c.sub}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Employee earnings */}
          <div className="card">
            <div className="flex items-center gap-2 mb-4">
              <Users size={18} className="text-gray-600" />
              <h2 className="font-semibold text-gray-900">Pagamento Funcionárias</h2>
            </div>
            {data.employeeEarnings.length === 0 && (
              <p className="text-sm text-gray-500 py-4 text-center">Nenhum trabalho registrado neste mês</p>
            )}
            <div className="space-y-3">
              {data.employeeEarnings.map((e, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                  <div>
                    <p className="font-medium text-sm text-gray-900">{e.name}</p>
                    <p className="text-xs text-gray-500">
                      {e.role_type === 'costureira' ? 'Costureira' : 'Auxiliar'} · {(e.total_meters || 0).toFixed(1)}m² · {fmt(e.rate_per_meter)}/m²
                    </p>
                  </div>
                  <span className="font-bold text-purple-700">{fmt(e.total_earned)}</span>
                </div>
              ))}
              {data.employeeEarnings.length > 0 && (
                <div className="flex justify-between font-semibold pt-2 border-t text-sm">
                  <span>Total a pagar</span>
                  <span className="text-purple-700">{fmt(data.employeeEarnings.reduce((s, e) => s + e.total_earned, 0))}</span>
                </div>
              )}
            </div>
          </div>

          {/* Curtain type breakdown */}
          <div className="card">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 size={18} className="text-gray-600" />
              <h2 className="font-semibold text-gray-900">Por Tipo de Cortina</h2>
            </div>
            {data.curtainBreakdown.length === 0 && (
              <p className="text-sm text-gray-500 py-4 text-center">Sem dados neste mês</p>
            )}
            <div className="space-y-2">
              {data.curtainBreakdown.map((c, i) => {
                const maxRevenue = Math.max(...data.curtainBreakdown.map(x => x.revenue))
                const pct = maxRevenue ? (c.revenue / maxRevenue) * 100 : 0
                return (
                  <div key={i}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="font-medium text-gray-900">{c.curtain_type_name}</span>
                      <div className="text-right">
                        <span className="font-semibold text-gray-900">{fmt(c.revenue)}</span>
                        <span className="text-gray-400 ml-1">({c.qty} un)</span>
                      </div>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full bg-rose-400 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Orders list */}
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Pedidos do Mês ({data.orders.length})</h2>
          {data.orders.length === 0 && <p className="text-sm text-gray-500 py-4 text-center">Nenhum pedido neste mês</p>}
          <div className="space-y-2">
            {data.orders.map(o => (
              <div key={o.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg text-sm">
                <div>
                  <p className="font-medium text-gray-900">{o.client_name} <span className="text-gray-400 font-normal">#{o.id}</span></p>
                  <p className="text-gray-500 text-xs">{fmtDate(o.created_at?.slice(0,10))} · Prazo: {fmtDate(o.deadline)}</p>
                </div>
                <div className="text-right flex items-center gap-2">
                  <div>
                    <StatusBadge status={o.status} />
                    <p className="font-semibold text-gray-900 mt-1">{fmt(o.total_price)}</p>
                  </div>
                  <StatusBadge status={o.payment_status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </>}
    </div>
  )
}
