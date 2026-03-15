import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async e => {
    e.preventDefault()
    if (form.password !== form.confirm) {
      return toast.error('As senhas não coincidem')
    }
    if (form.password.length < 6) {
      return toast.error('Senha deve ter pelo menos 6 caracteres')
    }
    setLoading(true)
    try {
      await register(form.name, form.email, form.password, form.phone)
      toast.success('Conta criada com sucesso!')
      navigate('/meus-pedidos')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao criar conta')
    } finally {
      setLoading(false)
    }
  }

  const set = (key) => (e) => setForm(p => ({ ...p, [key]: e.target.value }))

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-rose-50 to-pink-100 p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🧵</div>
          <h1 className="text-2xl font-bold text-gray-900">Criar Conta</h1>
          <p className="text-gray-500 text-sm mt-1">Ateliê Cortinas</p>
        </div>

        <div className="card">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Nome completo</label>
              <input type="text" className="input" placeholder="Seu nome"
                value={form.name} onChange={set('name')} required />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" className="input" placeholder="seu@email.com"
                value={form.email} onChange={set('email')} required />
            </div>
            <div>
              <label className="label">Telefone / WhatsApp</label>
              <input type="tel" className="input" placeholder="(11) 99999-9999"
                value={form.phone} onChange={set('phone')} />
            </div>
            <div>
              <label className="label">Senha</label>
              <input type="password" className="input" placeholder="Mínimo 6 caracteres"
                value={form.password} onChange={set('password')} required />
            </div>
            <div>
              <label className="label">Confirmar senha</label>
              <input type="password" className="input" placeholder="Repita a senha"
                value={form.confirm} onChange={set('confirm')} required />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
              {loading ? 'Criando conta...' : 'Criar conta'}
            </button>
          </form>
          <p className="text-center text-sm text-gray-500 mt-4">
            Já tem conta?{' '}
            <Link to="/login" className="text-rose-600 font-medium hover:underline">
              Fazer login
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
