import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { patientsApi } from '../api/client'
import { BRANCHES, branchColor, branchShort, initials, avatarGrad, calcAge, formatDate } from '../utils/helpers'

const FILTERS = [
  { key: 'all',   label: 'Все' },
  { key: 'grib',  label: 'Грибоедова' },
  { key: 'tokt',  label: 'Токтоналиева' },
  { key: 'suyu',  label: 'Суюмбаева' },
  { key: 'multi', label: '🔀 Несколько филиалов' },
]

export default function PatientsPage() {
  const [patients, setPatients] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const navigate = useNavigate()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = {}
      if (search) params.search = search
      if (filter !== 'all') params.branch_id = filter
      const r = await patientsApi.list(params)
      setPatients(r.data)
    } catch {}
    finally { setLoading(false) }
  }, [filter, search])

  useEffect(() => { load() }, [load])

  return (
    <div>
      <div className="toolbar">
        {FILTERS.map(f => (
          <button key={f.key} className={`filter-btn ${filter === f.key ? 'active' : ''}`} onClick={() => setFilter(f.key)}>
            {f.label}
          </button>
        ))}
        <input
          placeholder="Поиск по имени..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{
            padding: '5px 11px', background: 'var(--s2)', border: '1px solid var(--bd)',
            borderRadius: 'var(--rs)', color: 'var(--tx)', fontFamily: 'DM Sans, sans-serif',
            fontSize: '.78rem', outline: 'none', width: 200,
          }}
        />
        <button className="btn ml-auto" onClick={() => navigate('/booking')}>+ Записать пациента</button>
      </div>

      {loading
        ? <div className="loading-wrap"><div className="spinner" /><span>Загрузка...</span></div>
        : patients.length === 0
          ? <div className="empty-state"><div className="empty-icon">👥</div><p>Пациентов не найдено</p></div>
          : (
            <div className="grid-3">
              {patients.map(p => {
                const age = calcAge(p.birth_date)
                return (
                  <div key={p.id} className="patient-card" onClick={() => navigate(`/patients/${p.id}`)}>
                    <div className="pc-head">
                      <div className="avatar" style={{ width: 42, height: 42, background: avatarGrad(p.id) }}>
                        {initials(p.full_name)}
                      </div>
                      <div>
                        <div className="pc-name">{p.full_name}</div>
                        <div className="pc-id">#{p.id} · {age ? `${age} лет` : '—'}</div>
                      </div>
                    </div>
                    <div className="pc-row"><span className="pc-row-label">Телефон</span><span className="pc-row-val">{p.phone}</span></div>
                    {p.allergies && p.allergies !== '—' && (
                      <div className="pc-row"><span className="pc-row-label">⚠️ Аллергии</span><span style={{ fontSize: '.75rem', color: '#fbbf24', fontWeight: 500 }}>{p.allergies}</span></div>
                    )}
                    <div style={{ fontSize: '.62rem', color: 'var(--tx3)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 5 }}>Филиалы</div>
                    <div className="pc-branches">
                      {Object.values(BRANCHES).map(b => {
                        const visited = p.registered_branch?.id === b.id
                        return (
                          <div key={b.id} className="pc-branch-chip" style={{
                            background: visited ? b.color + '20' : 'var(--s3)',
                            color: visited ? b.color : 'var(--tx3)',
                            borderColor: visited ? b.color + '60' : 'var(--bd)',
                          }}>
                            {b.short}
                          </div>
                        )
                      })}
                    </div>
                    <div className="pc-footer">
                      <span>Рег.: {formatDate(p.registered_at)}</span>
                      {p.registered_branch && (
                        <span className="tag" style={{ background: p.registered_branch.color + '22', color: p.registered_branch.color }}>
                          {p.registered_branch.short_name}
                        </span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )
      }
    </div>
  )
}
