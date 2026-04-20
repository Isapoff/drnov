import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { appointmentsApi, patientsApi } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { branchColor, branchShort, STATUS_LABELS, initials, avatarGrad, calcAge, formatDate } from '../utils/helpers'

// ─── Doctor Dashboard ──────────────────────────────────────────────────────
export function DocDashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [appts, setAppts] = useState([])
  const [upcoming, setUpcoming] = useState([])

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10)
    appointmentsApi.list({ appt_date: today }).then(r => setAppts(r.data)).catch(() => {})
    // Next 7 days
    const next = new Date(); next.setDate(next.getDate() + 1)
    appointmentsApi.list({ doctor_id: user?.id }).then(r => {
      setUpcoming(r.data.filter(a => a.appointment_date > today).slice(0, 5))
    }).catch(() => {})
  }, [user?.id])

  const completed = appts.filter(a => a.status === 'completed').length
  const waiting   = appts.filter(a => a.status === 'scheduled').length
  const inProg    = appts.filter(a => a.status === 'in_progress').length

  return (
    <div>
      <div className="stats-row">
        <div className="stat-card"><div className="stat-label">Пациентов сегодня</div><div className="stat-value" style={{ color: 'var(--ac)' }}>{appts.length}</div><div className="stat-meta">Всего записей</div></div>
        <div className="stat-card"><div className="stat-label">Ожидают</div><div className="stat-value" style={{ color: 'var(--am)' }}>{waiting}</div><div className="stat-meta">Сейчас в очереди</div></div>
        <div className="stat-card"><div className="stat-label">В кабинете</div><div className="stat-value" style={{ color: 'var(--ac)' }}>{inProg}</div><div className="stat-meta">Прямо сейчас</div></div>
        <div className="stat-card"><div className="stat-label">Завершено</div><div className="stat-value" style={{ color: 'var(--gr)' }}>{completed}</div><div className="stat-meta">За сегодня</div></div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">Сегодня на приёме</div>
          {appts.length === 0
            ? <div className="empty-state" style={{ padding: '28px 0' }}><div className="empty-icon">📋</div><p>Нет записей на сегодня</p></div>
            : (
              <table className="data-table">
                <thead><tr><th>Пациент</th><th>Время</th><th>Причина</th><th>Статус</th><th></th></tr></thead>
                <tbody>
                  {appts.map(a => (
                    <tr key={a.id} className="clickable">
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div className="avatar" style={{ width: 28, height: 28, background: avatarGrad(a.patient?.id || 0), fontSize: '.62rem' }}>
                            {initials(a.patient?.full_name || '?')}
                          </div>
                          <span>{a.patient?.full_name || '—'}</span>
                          {a.is_cross_branch && <span className="cross-badge">🔀</span>}
                        </div>
                      </td>
                      <td style={{ color: 'var(--tx3)' }}>{a.appointment_time}</td>
                      <td style={{ color: 'var(--tx2)', fontSize: '.76rem', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.reason || '—'}</td>
                      <td><span className={`tag tag-status-${a.status}`}>{STATUS_LABELS[a.status]}</span></td>
                      <td>
                        <button className="btn btn-sm" onClick={() => a.patient && navigate(`/patients/${a.patient.id}`)}>
                          Карта
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          }
        </div>

        <div className="card">
          <div className="card-title">Ближайшие записи <button className="link" onClick={() => navigate('/doctor/schedule')}>Расписание →</button></div>
          {upcoming.length === 0
            ? <div style={{ color: 'var(--tx3)', fontSize: '.8rem', padding: '12px 0' }}>Нет предстоящих записей</div>
            : upcoming.map(a => (
              <div key={a.id} style={{ display: 'flex', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--bd)' }}>
                <div style={{ background: 'var(--s3)', borderRadius: 'var(--rs)', padding: '4px 8px', fontSize: '.72rem', fontWeight: 600, color: 'var(--tx2)', textAlign: 'center', minWidth: 52 }}>
                  <div>{formatDate(a.appointment_date).slice(0, 5)}</div>
                  <div>{a.appointment_time}</div>
                </div>
                <div>
                  <div style={{ fontSize: '.82rem', fontWeight: 500 }}>{a.patient?.full_name || '—'}</div>
                  <div style={{ fontSize: '.71rem', color: 'var(--tx3)', marginTop: 1 }}>{a.reason || 'Не указана'}</div>
                </div>
              </div>
            ))
          }
        </div>
      </div>
    </div>
  )
}

// ─── Doctor Schedule ───────────────────────────────────────────────────────
export function DocSchedulePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10))
  const [appts, setAppts] = useState([])

  useEffect(() => {
    appointmentsApi.list({ appt_date: selectedDate }).then(r => setAppts(r.data)).catch(() => {})
  }, [selectedDate])

  const times = ['08:30','09:00','09:30','10:00','10:30','11:00','11:30','14:00','14:30','15:00','15:30']

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: '1.15rem' }}>Моё расписание</div>
        <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)}
          style={{ padding: '5px 10px', background: 'var(--s2)', border: '1px solid var(--bd)', borderRadius: 'var(--rs)', color: 'var(--tx)', fontFamily: 'DM Sans, sans-serif', fontSize: '.8rem', outline: 'none', marginLeft: 'auto' }} />
      </div>

      <div className="grid-2">
        {/* Day schedule list */}
        <div className="card">
          <div className="card-title">Записи на {formatDate(selectedDate)}</div>
          {appts.length === 0
            ? <div className="empty-state" style={{ padding: '28px 0' }}><div className="empty-icon">📅</div><p>Нет записей на этот день</p></div>
            : times.map(time => {
              const slot = appts.filter(a => a.appointment_time === time)
              if (!slot.length) return null
              return slot.map(a => (
                <div key={a.id} style={{ display: 'flex', gap: 10, padding: '10px 0', borderBottom: '1px solid var(--bd)', alignItems: 'center' }}>
                  <div style={{ fontSize: '.78rem', color: 'var(--tx3)', width: 44, flexShrink: 0, fontWeight: 600 }}>{time}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '.83rem', fontWeight: 600 }}>
                      {a.patient?.full_name || '—'}
                      {a.is_cross_branch && <span className="cross-badge" style={{ marginLeft: 6 }}>🔀 из {a.booked_from_branch?.short_name}</span>}
                    </div>
                    <div style={{ fontSize: '.72rem', color: 'var(--tx3)', marginTop: 2 }}>{a.reason || 'Причина не указана'}</div>
                  </div>
                  <span className={`tag tag-status-${a.status}`}>{STATUS_LABELS[a.status]}</span>
                  <button className="btn btn-sm" onClick={() => a.patient && navigate(`/patients/${a.patient.id}`)}>Карта</button>
                </div>
              ))
            })
          }
        </div>

        {/* Week overview */}
        <div className="card">
          <div className="card-title">Ближайшие 7 дней</div>
          {[0, 1, 2, 3, 4, 5, 6].map(offset => {
            const d = new Date(); d.setDate(d.getDate() + offset)
            const ds = d.toISOString().slice(0, 10)
            const isToday = offset === 0
            return (
              <div key={ds} onClick={() => setSelectedDate(ds)} style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '9px 10px',
                borderRadius: 'var(--rs)', cursor: 'pointer', marginBottom: 3,
                background: selectedDate === ds ? 'rgba(33,150,243,.1)' : 'transparent',
                border: selectedDate === ds ? '1px solid rgba(33,150,243,.25)' : '1px solid transparent',
              }}>
                <div style={{ width: 48, flexShrink: 0 }}>
                  <div style={{ fontSize: '.7rem', fontWeight: 700, color: isToday ? 'var(--ac)' : 'var(--tx2)' }}>
                    {d.toLocaleDateString('ru-RU', { weekday: 'short' }).toUpperCase()}
                  </div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: isToday ? 'var(--ac)' : 'var(--tx)', fontFamily: "'Libre Baskerville', serif" }}>
                    {d.getDate()}
                  </div>
                </div>
                <div style={{ flex: 1, fontSize: '.77rem', color: 'var(--tx3)' }}>
                  {isToday ? `Сегодня · ${appts.length} записей` : formatDate(ds).slice(0, 5)}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ─── Doctor Patients ───────────────────────────────────────────────────────
export function DocPatientsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [patients, setPatients] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    const params = search ? { search } : {}
    patientsApi.list(params).then(r => setPatients(r.data)).catch(() => {}).finally(() => setLoading(false))
  }, [search])

  return (
    <div>
      <div className="toolbar">
        <input placeholder="Поиск пациентов..." value={search} onChange={e => setSearch(e.target.value)}
          style={{ padding: '5px 11px', background: 'var(--s2)', border: '1px solid var(--bd)', borderRadius: 'var(--rs)', color: 'var(--tx)', fontFamily: 'DM Sans, sans-serif', fontSize: '.78rem', outline: 'none', width: 220 }} />
        <span style={{ fontSize: '.78rem', color: 'var(--tx3)' }}>{patients.length} пациентов</span>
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
                      <div className="avatar" style={{ width: 40, height: 40, background: avatarGrad(p.id) }}>{initials(p.full_name)}</div>
                      <div>
                        <div className="pc-name">{p.full_name}</div>
                        <div className="pc-id">{age ? `${age} лет` : '—'} · {p.gender || '—'}</div>
                      </div>
                    </div>
                    <div className="pc-row"><span className="pc-row-label">Телефон</span><span className="pc-row-val">{p.phone}</span></div>
                    {p.allergies && p.allergies !== '—' && (
                      <div style={{ fontSize: '.73rem', color: '#fbbf24', marginBottom: 6 }}>⚠️ {p.allergies}</div>
                    )}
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
