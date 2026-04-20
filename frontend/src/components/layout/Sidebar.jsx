import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { initials, avatarGrad } from '../../utils/helpers'

const ADMIN_NAV = [
  { to: '/dashboard',  icon: '📊', label: 'Дашборд' },
  { to: '/patients',   icon: '👥', label: 'Пациенты' },
  { to: '/booking',    icon: '📋', label: 'Запись пациентов' },
  { to: '/schedule',   icon: '📅', label: 'Расписание' },
  { to: '/branches',   icon: '🏢', label: 'Филиалы' },
  { to: '/doctors',    icon: '👨‍⚕️', label: 'Врачи' },
]

const DOCTOR_NAV = [
  { to: '/doctor/dashboard', icon: '📊', label: 'Обзор' },
  { to: '/doctor/schedule',  icon: '📅', label: 'Моё расписание' },
  { to: '/doctor/patients',  icon: '👥', label: 'Мои пациенты' },
]

export default function Sidebar() {
  const { user, logout, isDoctor } = useAuth()
  const navigate = useNavigate()
  const nav = isDoctor ? DOCTOR_NAV : ADMIN_NAV
  const branch = user?.branch

  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <aside style={{
      width: 228, minWidth: 228, background: 'var(--s1)',
      borderRight: '1px solid var(--bd)', display: 'flex', flexDirection: 'column',
      position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 50, overflowY: 'auto'
    }}>
      {/* Logo */}
      <div style={{ padding: '16px 15px 12px', borderBottom: '1px solid var(--bd)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 2 }}>
          <div style={{ width: 32, height: 32, background: 'var(--ac)', borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', flexShrink: 0 }}>🏥</div>
          <div>
            <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: '1.05rem' }}>Dr. Novikov</div>
            <div style={{ fontSize: '.6rem', color: 'var(--tx3)', textTransform: 'uppercase', letterSpacing: '.07em' }}>Медицинский центр</div>
          </div>
        </div>
      </div>

      {/* Role pill */}
      <div style={{
        display: 'inline-flex', alignItems: 'center', gap: 5,
        margin: '8px 12px 4px',
        padding: '4px 10px', borderRadius: 20,
        fontSize: '.67rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.06em',
        ...(isDoctor
          ? { background: 'rgba(29,185,84,.14)', color: 'var(--gr)', border: '1px solid rgba(29,185,84,.28)' }
          : { background: 'rgba(33,150,243,.14)', color: 'var(--ac)', border: '1px solid rgba(33,150,243,.28)' })
      }}>
        {isDoctor ? '👨‍⚕️' : '🖥️'} {isDoctor ? (user?.specialization || 'Врач') : 'Администратор'}
      </div>

      {/* Branch info (admin only) */}
      {!isDoctor && branch && (
        <div style={{ margin: '4px 10px 6px', background: 'var(--s2)', border: '1px solid var(--bd)', borderRadius: 'var(--rs)', padding: '7px 10px' }}>
          <div style={{ fontSize: '.59rem', color: 'var(--tx3)', textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 2 }}>Мой филиал</div>
          <div style={{ fontSize: '.8rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: branch.color || 'var(--ac)', display: 'inline-block' }}></span>
            {branch.short_name}
          </div>
        </div>
      )}

      {/* Nav */}
      <nav style={{ padding: '6px 8px', flex: 1 }}>
        <div style={{ fontSize: '.59rem', color: 'var(--tx3)', textTransform: 'uppercase', letterSpacing: '.1em', padding: '9px 10px 3px', fontWeight: 600 }}>
          {isDoctor ? 'Мой кабинет' : 'Главное'}
        </div>
        {nav.map(item => (
          <NavLink key={item.to} to={item.to} style={({ isActive }) => ({
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '7px 10px', borderRadius: 'var(--rs)',
            cursor: 'pointer', fontSize: '.81rem', textDecoration: 'none',
            marginBottom: 1, transition: 'all .13s',
            background: isActive ? 'rgba(33,150,243,.12)' : 'transparent',
            color: isActive ? 'var(--ac)' : 'var(--tx2)',
            fontWeight: isActive ? 600 : 400,
          })}>
            <span style={{ fontSize: '.9rem', width: 18, textAlign: 'center' }}>{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* User footer */}
      <div style={{ padding: '9px', borderTop: '1px solid var(--bd)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 8, background: 'var(--s2)', borderRadius: 'var(--rs)', marginBottom: 6 }}>
          <div className="avatar" style={{ width: 30, height: 30, background: avatarGrad(user?.id || 0), fontSize: '.72rem' }}>
            {initials(user?.full_name || '')}
          </div>
          <div>
            <div style={{ fontSize: '.77rem', fontWeight: 600, lineHeight: 1.3 }}>
              {user?.full_name?.split(' ').slice(0, 2).join(' ') || 'Пользователь'}
            </div>
            <div style={{ fontSize: '.61rem', color: 'var(--tx3)' }}>
              {isDoctor ? user?.specialization : (branch?.short_name || '')}
            </div>
          </div>
        </div>
        <button onClick={handleLogout} style={{
          width: '100%', padding: '5px', background: 'none',
          border: '1px solid var(--bd)', borderRadius: 'var(--rs)',
          color: 'var(--tx3)', fontSize: '.7rem', cursor: 'pointer',
          fontFamily: 'DM Sans, sans-serif', transition: 'all .13s'
        }}
          onMouseOver={e => { e.target.style.borderColor = 'var(--rd)'; e.target.style.color = 'var(--rd)' }}
          onMouseOut={e => { e.target.style.borderColor = 'var(--bd)'; e.target.style.color = 'var(--tx3)' }}
        >← Выйти</button>
      </div>
    </aside>
  )
}
