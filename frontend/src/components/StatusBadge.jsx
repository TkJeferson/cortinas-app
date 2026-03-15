const STATUS_MAP = {
  pendente:     { label: 'Pendente',      color: 'bg-yellow-100 text-yellow-800' },
  em_producao:  { label: 'Em Produção',   color: 'bg-blue-100 text-blue-800' },
  pronto:       { label: 'Pronto',        color: 'bg-green-100 text-green-800' },
  entregue:     { label: 'Entregue',      color: 'bg-gray-100 text-gray-700' },
  cancelado:    { label: 'Cancelado',     color: 'bg-red-100 text-red-700' },
  nao_pago:     { label: 'Não pago',      color: 'bg-red-100 text-red-700' },
  parcial:      { label: 'Sinal pago',    color: 'bg-orange-100 text-orange-700' },
  pago:         { label: 'Pago',          color: 'bg-green-100 text-green-800' },
}

export default function StatusBadge({ status }) {
  const s = STATUS_MAP[status] || { label: status, color: 'bg-gray-100 text-gray-700' }
  return <span className={`badge ${s.color}`}>{s.label}</span>
}
