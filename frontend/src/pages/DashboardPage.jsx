import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { dashboardApi, appointmentsApi } from '../api/client'
import { branchColor, branchShort, STATUS_LABELS, STATUS_TAG, initials, avatarGrad, formatDate } from '../utils/helpers'

export default function DashboardPage() {
  const [data, setData] = useState(null)
  const [appts, setAppts] = useState([])
  const navigate = useNavigate()

  useEffect(() => {
    dashboardApi.get().then(r => setData(r.data)).catch(() => {})
    const today = new Date().toISOString().slice(0, 10)
    appointmentsApi.list({ appt_date: today }).then(r => setAppts(r.data)).catch(() => {})
  }, [])

  if (!data) return <div className="loading-wrap"><div className="spinner" /><span>Загрузка...</span></div>

  const max = Math.max(...(data.branch_loads?.map(b => b.today) || [1]), 1)

  return (
    <div>
      {/* Stats */}
      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-label">Пациентов сегодня</div>
          <div className="stat-value" style={{ color: 'var(--ac)' }}>{data.today_total}</div>
          <div className="stat-meta">Все филиалы</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Всего в базе</div>
          <div className="stat-value" style={{ color: '#e040fb' }}>{data.total_patients}</div>
          <div className="stat-meta">Зарегистрированных</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Межфилиальных</div>
          <div className="stat-value" style={{ color: 'var(--am)' }}>{data.cross_branch_today}</div>
          <div className="stat-meta">Записей сегодня</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Свободных слотов</div>
          <div className="stat-value" style={{ color: 'var(--gr)' }}>{data.free_slots_today}</div>
          <div className="stat-meta">На сегодня</div>
        </div>
      </div>

      {/* Branch loads + feed */}
      <div className="grid-2 mb-16">
        <div className="card">
          <div className="card-title">
            Загруженность по филиалам
            <button className="link" onClick={() => navigate('/branches')}>→ Подробнее</button>
          </div>
          {data.branch_loads?.map(b => (
            <div key={b.branch_id} className="bar-item">
              <div className="bar-head">
                <span style={{ fontWeight: 500 }}>{b.branch_name}</span>
                <span style={{ color: 'var(--tx3)' }}>{b.today} пациентов сегодня</span>
              </div>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${(b.today / max * 100).toFixed(0)}%`, background: b.color }} />
              </div>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="card-title">Активность</div>
          {data.feed?.length ? data.feed.map((f, i) => (
            <div key={i} className="feed-item">
              <div className="feed-dot" style={{ background: f.cross ? 'var(--am)' : 'var(--gr)' }} />
              <div>
                <div className="feed-text" dangerouslySetInnerHTML={{ __html: f.message }} />
                <div className="feed-time">{f.time}</div>
              </div>
            </div>
          )) : <div style={{ color: 'var(--tx3)', fontSize: '.8rem' }}>Нет активности</div>}
        </div>
      </div>

      {/* Today's appointments */}
      <div className="card">
        <div className="card-title">
          Записи сегодня
          <button className="link" onClick={() => navigate('/schedule')}>Расписание →</button>
        </div>
        {appts.length === 0
          ? <div className="empty-state"><div className="empty-icon">📋</div><p>Нет записей на сегодня</p></div>
          : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Пациент</th><th>Филиал</th><th>Врач</th><th>Время</th><th>Статус</th><th>Тип</th>
                </tr>
              </thead>
              <tbody>
                {appts.slice(0, 10).map(a => (
                  <tr key={a.id} className="clickable" onClick={() => a.patient && navigate(`/patients/${a.patient.id}`)}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="avatar" style={{ width: 28, height: 28, background: avatarGrad(a.patient?.id || 0), fontSize: '.62rem' }}>
                          {initials(a.patient?.full_name || '?')}
                        </div>
                        <strong>{a.patient?.full_name || '—'}</strong>
                      </div>
                    </td>
                    <td>
                      <span className="tag" style={{ background: branchColor(a.branch_id) + '22', color: branchColor(a.branch_id) }}>
                        {branchShort(a.branch_id)}
                      </span>
                      {a.is_cross_branch && a.booked_from_branch && (
                        <span className="cross-badge" style={{ marginLeft: 5 }}>🔀 из {a.booked_from_branch.short_name}</span>
                      )}
                    </td>
                    <td style={{ color: 'var(--tx2)', fontSize: '.78rem' }}>
                      {a.doctor?.full_name?.split(' ').slice(0, 2).join(' ')} · {a.doctor?.specialization}
                    </td>
                    <td style={{ color: 'var(--tx3)' }}>{a.appointment_time}</td>
                    <td><span className={`tag tag-status-${a.status}`}>{STATUS_LABELS[a.status]}</span></td>
                    <td><span className={`tag ${a.is_cross_branch ? 'tag-amber' : 'tag-blue'}`}>{a.is_cross_branch ? 'Межфилиальная' : 'Обычная'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
      </div>
    </div>
  )
}
