// SchedulePage.jsx
import { useState, useEffect } from 'react'
import { appointmentsApi, usersApi } from '../api/client'
import { useNavigate } from 'react-router-dom'
import { BRANCHES, branchColor, STATUS_LABELS, STATUS_TAG, initials, avatarGrad, formatDate } from '../utils/helpers'

const TIMES = ['08:30','09:00','09:30','10:00','10:30','11:00','11:30','14:00','14:30','15:00','15:30']
const WEEK_DAYS = ['Пн','Вт','Ср','Чт','Пт']

export function SchedulePage() {
  const [selectedBranch, setSelectedBranch] = useState('grib')
  const [doctors, setDoctors] = useState([])
  const [appointments, setAppointments] = useState([])
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10))
  const navigate = useNavigate()

  useEffect(() => {
    usersApi.list({ role: 'doctor', branch_id: selectedBranch }).then(r => setDoctors(r.data)).catch(() => {})
  }, [selectedBranch])

  useEffect(() => {
    appointmentsApi.list({ branch_id: selectedBranch, appt_date: selectedDate })
      .then(r => setAppointments(r.data)).catch(() => {})
  }, [selectedBranch, selectedDate])

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14, flexWrap: 'wrap' }}>
        <div className="tabs" style={{ margin: 0, border: 'none' }}>
          {Object.values(BRANCHES).map(b => (
            <button key={b.id} className={`tab-btn ${selectedBranch === b.id ? 'active' : ''}`} onClick={() => setSelectedBranch(b.id)}>
              {b.short}
            </button>
          ))}
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)}
            style={{ padding: '5px 10px', background: 'var(--s2)', border: '1px solid var(--bd)', borderRadius: 'var(--rs)', color: 'var(--tx)', fontFamily: 'DM Sans, sans-serif', fontSize: '.8rem', outline: 'none' }} />
          <button className="btn" onClick={() => navigate('/booking')}>+ Запись</button>
        </div>
      </div>

      <div className="card">
        {doctors.length === 0
          ? <div className="empty-state"><div className="empty-icon">👨‍⚕️</div><p>Нет врачей в этом филиале</p></div>
          : (
            <div style={{ overflowX: 'auto' }}>
              <div style={{ display: 'grid', gridTemplateColumns: `72px repeat(${doctors.length}, 1fr)`, gap: 1, background: 'var(--bd)', minWidth: 500 }}>
                <div style={{ background: 'var(--s2)', padding: '6px 8px', fontSize: '.63rem', color: 'var(--tx3)', display: 'flex', alignItems: 'center' }}>Время</div>
                {doctors.map(d => (
                  <div key={d.id} style={{ background: 'var(--s2)', padding: '7px 9px', fontSize: '.72rem', fontWeight: 600, color: 'var(--tx2)', textAlign: 'center' }}>
                    {d.full_name.split(' ').slice(0, 2).join(' ')}<br />
                    <span style={{ fontSize: '.65rem', fontWeight: 400, color: 'var(--tx3)' }}>{d.specialization}</span>
                  </div>
                ))}
                {TIMES.map(time => (
                  <>
                    <div key={`t-${time}`} style={{ background: 'var(--s2)', padding: '6px 8px', fontSize: '.68rem', color: 'var(--tx3)', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', minHeight: 48 }}>{time}</div>
                    {doctors.map(d => {
                      const slot = appointments.filter(a => a.appointment_time === time && a.doctor?.id === d.id)
                      return (
                        <div key={`${time}-${d.id}`} style={{ background: 'var(--s1)', padding: '5px 7px', minHeight: 48, cursor: 'pointer' }}
                          onClick={() => navigate('/booking')}>
                          {slot.map(a => (
                            <div key={a.id}
                              style={{ background: a.is_cross_branch ? '#6d4c00' : branchColor(selectedBranch), borderRadius: 4, padding: '3px 7px', fontSize: '.68rem', marginBottom: 3, cursor: 'pointer', lineHeight: 1.3, position: 'relative' }}
                              onClick={e => { e.stopPropagation(); a.patient && navigate(`/patients/${a.patient.id}`) }}
                            >
                              {a.is_cross_branch && (
                                <span style={{ position: 'absolute', top: 2, right: 3, fontSize: '.55rem', background: 'rgba(255,255,255,.22)', padding: '0 3px', borderRadius: 2, fontWeight: 700 }}>🔀</span>
                              )}
                              <div style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>
                                {a.patient?.full_name?.split(' ')[0]} {a.patient?.full_name?.split(' ')[1]}
                              </div>
                              <div style={{ color: 'rgba(255,255,255,.65)', fontSize: '.62rem' }}>{a.reason?.slice(0, 20)}</div>
                            </div>
                          ))}
                        </div>
                      )
                    })}
                  </>
                ))}
              </div>
            </div>
          )
        }
      </div>
    </div>
  )
}

// BranchesPage.jsx
export function BranchesPage() {
  const navigate = useNavigate()
  return (
    <div>
      <div className="grid-3" style={{ marginBottom: 16 }}>
        {Object.values(BRANCHES).map((b, i) => (
          <div key={b.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: 18, background: `linear-gradient(135deg, ${b.color}cc, ${b.color}66)`, position: 'relative' }}>
              <div style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', fontFamily: "'Libre Baskerville', serif", fontSize: '3rem', color: 'rgba(255,255,255,.07)', lineHeight: 1 }}>{i + 1}</div>
              <div style={{ fontWeight: 700, fontSize: '1rem', color: '#fff', position: 'relative', zIndex: 1 }}>ул. {b.name}</div>
            </div>
            <div style={{ padding: 14 }}>
              <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
                <button className="btn" style={{ flex: 1, justifyContent: 'center', fontSize: '.74rem', padding: 7 }} onClick={() => navigate('/patients')}>Пациенты</button>
                <button className="btn-ghost" style={{ flex: 1, fontSize: '.74rem' }} onClick={() => navigate('/schedule')}>Расписание</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-title">Пациенты, посещающие несколько филиалов</div>
        <div style={{ color: 'var(--tx3)', fontSize: '.82rem', padding: '12px 0' }}>
          Перейдите в раздел «Пациенты» и выберите фильтр «🔀 Несколько филиалов»
        </div>
      </div>
    </div>
  )
}

// DoctorsPage.jsx
export function DoctorsPage() {
  const [doctors, setDoctors] = useState([])
  const [filterBranch, setFilterBranch] = useState('all')

  useEffect(() => {
    const params = filterBranch !== 'all' ? { role: 'doctor', branch_id: filterBranch } : { role: 'doctor' }
    usersApi.list(params).then(r => setDoctors(r.data)).catch(() => {})
  }, [filterBranch])

  return (
    <div>
      <div className="toolbar">
        {[{ key: 'all', label: 'Все' }, ...Object.values(BRANCHES).map(b => ({ key: b.id, label: b.short }))].map(f => (
          <button key={f.key} className={`filter-btn ${filterBranch === f.key ? 'active' : ''}`} onClick={() => setFilterBranch(f.key)}>{f.label}</button>
        ))}
      </div>
      <div className="grid-3">
        {doctors.map(d => (
          <div key={d.id} className="card" style={{ marginBottom: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 11 }}>
              <div className="avatar" style={{ width: 44, height: 44, background: avatarGrad(d.id) }}>{initials(d.full_name)}</div>
              <div>
                <div style={{ fontSize: '.86rem', fontWeight: 600 }}>{d.full_name}</div>
                <div style={{ fontSize: '.7rem', color: 'var(--tx3)' }}>{d.specialization} · Стаж {d.experience_years} лет</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid var(--bd)' }}>
              <span className="tag" style={{ background: branchColor(d.branch_id) + '22', color: branchColor(d.branch_id) }}>
                {d.branch?.short_name || d.branch_id}
              </span>
              <span className="tag tag-green">На смене</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
