import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Демо-аккаунты — просто нажми кнопку, без пароля
const DEMO_ADMIN  = 'admin.grib@drnovikov.kg'
const DEMO_DOCTOR = 'ivanov@drnovikov.kg'
const DEMO_PASS   = '1234'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate  = useNavigate()
  const [loading, setLoading] = useState(null) // 'admin' | 'doctor' | null
  const [error, setError]     = useState('')

  const enter = async (role) => {
    setError('')
    setLoading(role)
    try {
      const email = role === 'admin' ? DEMO_ADMIN : DEMO_DOCTOR
      const u = await login(email, DEMO_PASS)
      navigate(u.role === 'doctor' ? '/doctor/dashboard' : '/dashboard')
    } catch {
      setError('Не удалось войти. Убедитесь что сервер запущен.')
    } finally {
      setLoading(null)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'radial-gradient(ellipse at 35% 45%, #0d2540 0%, var(--bg) 65%)',
    }}>
      <div style={{ width: 460, maxWidth: '95vw' }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{
            width: 64, height: 64, background: 'var(--ac)', borderRadius: 16,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1.8rem', margin: '0 auto 16px',
            boxShadow: '0 8px 32px rgba(33,150,243,.35)',
          }}>🏥</div>
          <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: '2.2rem', letterSpacing: '-.5px' }}>
            Dr. Novikov
          </div>
          <div style={{ fontSize: '.72rem', color: 'var(--tx3)', letterSpacing: '.12em', textTransform: 'uppercase', marginTop: 6 }}>
            Медицинский центр · Бишкек
          </div>
        </div>

        {/* Role buttons */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>

          {/* Admin */}
          <button
            onClick={() => enter('admin')}
            disabled={!!loading}
            style={{
              padding: '28px 20px',
              background: loading === 'admin' ? 'rgba(33,150,243,.18)' : 'var(--s1)',
              border: '2px solid',
              borderColor: loading === 'admin' ? 'var(--ac)' : 'var(--bd)',
              borderRadius: 12,
              cursor: loading ? 'wait' : 'pointer',
              transition: 'all .18s',
              textAlign: 'center',
              fontFamily: 'DM Sans, sans-serif',
            }}
            onMouseOver={e => { if (!loading) e.currentTarget.style.borderColor = 'var(--ac)' }}
            onMouseOut={e => { if (loading !== 'admin') e.currentTarget.style.borderColor = 'var(--bd)' }}
          >
            <div style={{ fontSize: '2.4rem', marginBottom: 12 }}>🖥️</div>
            <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--tx)', marginBottom: 6 }}>
              {loading === 'admin' ? 'Входим...' : 'Администратор'}
            </div>
            <div style={{ fontSize: '.75rem', color: 'var(--tx3)', lineHeight: 1.5 }}>
              Запись пациентов<br />Расписание · Филиалы
            </div>
          </button>

          {/* Doctor */}
          <button
            onClick={() => enter('doctor')}
            disabled={!!loading}
            style={{
              padding: '28px 20px',
              background: loading === 'doctor' ? 'rgba(29,185,84,.12)' : 'var(--s1)',
              border: '2px solid',
              borderColor: loading === 'doctor' ? 'var(--gr)' : 'var(--bd)',
              borderRadius: 12,
              cursor: loading ? 'wait' : 'pointer',
              transition: 'all .18s',
              textAlign: 'center',
              fontFamily: 'DM Sans, sans-serif',
            }}
            onMouseOver={e => { if (!loading) e.currentTarget.style.borderColor = 'var(--gr)' }}
            onMouseOut={e => { if (loading !== 'doctor') e.currentTarget.style.borderColor = 'var(--bd)' }}
          >
            <div style={{ fontSize: '2.4rem', marginBottom: 12 }}>👨‍⚕️</div>
            <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--tx)', marginBottom: 6 }}>
              {loading === 'doctor' ? 'Входим...' : 'Врач'}
            </div>
            <div style={{ fontSize: '.75rem', color: 'var(--tx3)', lineHeight: 1.5 }}>
              Диагнозы · Анализы<br />Моё расписание
            </div>
          </button>

        </div>

        {error && (
          <div style={{
            color: 'var(--rd)', fontSize: '.8rem',
            padding: '10px 14px', background: 'rgba(229,57,53,.1)',
            borderRadius: 'var(--rs)', border: '1px solid rgba(229,57,53,.25)',
            textAlign: 'center', marginBottom: 10,
          }}>
            ⚠️ {error}
          </div>
        )}

        <div style={{ textAlign: 'center', fontSize: '.72rem', color: 'var(--tx3)' }}>
          Демо-режим · Нажмите на свою роль для входа
        </div>

      </div>
    </div>
  )
}