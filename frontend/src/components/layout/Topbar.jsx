import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { patientsApi } from '../../api/client'
import { initials, avatarGrad, calcAge } from '../../utils/helpers'

const PAGE_TITLES = {
  '/dashboard':        { title: 'Дашборд',           crumb: 'Dr. Novikov / Обзор' },
  '/patients':         { title: 'Пациенты',           crumb: 'Dr. Novikov / Пациенты' },
  '/booking':          { title: 'Запись пациентов',   crumb: 'Dr. Novikov / Запись' },
  '/schedule':         { title: 'Расписание',         crumb: 'Dr. Novikov / Расписание' },
  '/branches':         { title: 'Филиалы',            crumb: 'Dr. Novikov / Филиалы' },
  '/doctors':          { title: 'Врачи',              crumb: 'Dr. Novikov / Врачи' },
  '/doctor/dashboard': { title: 'Мой кабинет',        crumb: 'Dr. Novikov / Врач / Обзор' },
  '/doctor/schedule':  { title: 'Моё расписание',     crumb: 'Dr. Novikov / Врач / Расписание' },
  '/doctor/patients':  { title: 'Мои пациенты',       crumb: 'Dr. Novikov / Врач / Пациенты' },
}

export default function Topbar({ pathname }) {
  const meta = Object.entries(PAGE_TITLES).find(([k]) => pathname.startsWith(k))?.[1]
          || { title: 'Dr. Novikov', crumb: 'Dr. Novikov' }

  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)
  const timerRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (query.length < 2) { setResults([]); setOpen(false); return }
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(async () => {
      try {
        const r = await patientsApi.list({ search: query })
        setResults(r.data.slice(0, 6))
        setOpen(true)
      } catch {}
    }, 300)
  }, [query])

  const go = (id) => {
    setQuery(''); setOpen(false)
    navigate(`/patients/${id}`)
  }

  return (
    <div style={{
      background: 'var(--s1)', borderBottom: '1px solid var(--bd)',
      padding: '0 22px', height: 50,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      position: 'sticky', top: 0, zIndex: 40,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ fontSize: '.94rem', fontWeight: 600 }}>{meta.title}</div>
        <div style={{ fontSize: '.71rem', color: 'var(--tx3)' }}>{meta.crumb}</div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {/* Search */}
        <div style={{ position: 'relative' }}>
          <div style={{
            background: 'var(--s2)', border: '1px solid var(--bd)', borderRadius: 'var(--rs)',
            display: 'flex', alignItems: 'center', gap: 6, padding: '5px 10px',
          }}>
            <span style={{ color: 'var(--tx3)', fontSize: '.85rem' }}>🔍</span>
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              onBlur={() => setTimeout(() => setOpen(false), 200)}
              placeholder="Поиск пациентов..."
              style={{
                background: 'none', border: 'none', outline: 'none',
                color: 'var(--tx)', fontFamily: 'DM Sans, sans-serif',
                fontSize: '.79rem', width: 185,
              }}
            />
          </div>
          {open && results.length > 0 && (
            <div style={{
              position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 3,
              background: 'var(--s2)', border: '1px solid var(--bd2)', borderRadius: 'var(--rs)',
              boxShadow: '0 8px 24px rgba(0,0,0,.5)', zIndex: 300, overflow: 'hidden',
            }}>
              {results.map(p => (
                <div key={p.id} onClick={() => go(p.id)} style={{
                  padding: '8px 12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 9,
                  borderBottom: '1px solid var(--bd)', transition: 'background .12s',
                }}
                  onMouseOver={e => e.currentTarget.style.background = 'var(--s3)'}
                  onMouseOut={e => e.currentTarget.style.background = 'transparent'}
                >
                  <div className="avatar" style={{ width: 28, height: 28, background: avatarGrad(p.id), fontSize: '.63rem' }}>
                    {initials(p.full_name)}
                  </div>
                  <div>
                    <div style={{ fontSize: '.8rem', fontWeight: 500 }}>{p.full_name}</div>
                    <div style={{ fontSize: '.68rem', color: 'var(--tx3)' }}>
                      {calcAge(p.birth_date) ? `${calcAge(p.birth_date)} лет · ` : ''}{p.phone}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
