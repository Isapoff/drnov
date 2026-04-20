import { useState, useEffect } from 'react'
import { patientsApi, appointmentsApi, usersApi } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { BRANCHES, branchColor, branchShort, STATUS_LABELS, STATUS_TAG, initials, avatarGrad, formatDate } from '../utils/helpers'
import { useNavigate } from 'react-router-dom'

const TIMES = ['08:30','09:00','09:30','10:00','10:30','11:00','11:30','14:00','14:30','15:00','15:30']

export default function BookingPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [doctors, setDoctors] = useState([])
  const [todayAppts, setTodayAppts] = useState([])
  const [crossAppts, setCrossAppts] = useState([])
  const [searchResult, setSearchResult] = useState(null)
  const [searchQ, setSearchQ] = useState('')
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState('')

  const [form, setForm] = useState({
    patient_id: null,
    patient_name: '', patient_phone: '', patient_gender: 'Женский', patient_birth_date: '',
    patient_allergies: '',
    doctor_id: '',
    branch_id: user?.branch_id || 'grib',
    appointment_date: new Date().toISOString().slice(0, 10),
    appointment_time: '09:00',
    reason: '',
    is_cross_branch: false,
    booked_from_branch_id: user?.branch_id || 'grib',
  })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const isCross = form.branch_id !== (user?.branch_id || 'grib')

  useEffect(() => {
    usersApi.list({ role: 'doctor', branch_id: form.branch_id }).then(r => {
      setDoctors(r.data)
      if (r.data.length > 0) set('doctor_id', r.data[0].id)
    }).catch(() => {})
  }, [form.branch_id])

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10)
    appointmentsApi.list({ appt_date: today, branch_id: user?.branch_id }).then(r => setTodayAppts(r.data)).catch(() => {})
    appointmentsApi.list({ appt_date: today }).then(r => {
      setCrossAppts(r.data.filter(a => a.is_cross_branch))
    }).catch(() => {})
  }, [])

  // Patient search
  useEffect(() => {
    if (searchQ.length < 2) { setSearchResult(null); return }
    const t = setTimeout(async () => {
      try {
        const r = await patientsApi.list({ search: searchQ })
        setSearchResult(r.data[0] || null)
      } catch {}
    }, 300)
    return () => clearTimeout(t)
  }, [searchQ])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = { ...form, is_cross_branch: isCross, booked_from_branch_id: isCross ? user?.branch_id : null }
      if (!payload.patient_id) { delete payload.patient_id }
      await appointmentsApi.create(payload)
      setSuccess(isCross
        ? `✅ Запись создана в филиале "${BRANCHES[form.branch_id]?.short}". Врач и администратор уведомлены.`
        : '✅ Запись успешно создана.')
      setForm(f => ({ ...f, patient_name: '', patient_phone: '', reason: '', patient_id: null }))
      setSearchQ('')
      // Reload today's appointments
      const today = new Date().toISOString().slice(0, 10)
      appointmentsApi.list({ appt_date: today, branch_id: user?.branch_id }).then(r => setTodayAppts(r.data)).catch(() => {})
    } catch (err) {
      alert(err.response?.data?.detail || 'Ошибка при создании записи')
    } finally { setSaving(false) }
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
      {/* Left: form */}
      <div>
        {/* Cross-branch panel */}
        <div className="cross-panel">
          <div className="cross-panel-title">🔀 Запись в любой филиал</div>
          <div style={{ fontSize: '.78rem', color: 'var(--tx2)', lineHeight: 1.65 }}>
            Вы можете записать пациента в <strong style={{ color: 'var(--tx)' }}>любой из трёх филиалов</strong>,
            независимо от вашего текущего. Запись сразу появится у администратора и врача выбранного филиала.
          </div>
        </div>

        {/* Find existing patient */}
        <div className="card mb-12">
          <div className="card-title">Поиск существующего пациента</div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>ФИО пациента</label>
            <input value={searchQ} onChange={e => setSearchQ(e.target.value)} placeholder="Начните вводить..." />
          </div>
          {searchResult && (
            <div style={{
              marginTop: 10, padding: '10px 12px',
              background: 'rgba(29,185,84,.07)', border: '1px solid rgba(29,185,84,.2)',
              borderRadius: 'var(--r)', display: 'flex', alignItems: 'center', gap: 10,
            }}>
              <div className="avatar" style={{ width: 36, height: 36, background: avatarGrad(searchResult.id), fontSize: '.8rem' }}>
                {initials(searchResult.full_name)}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: '.85rem' }}>{searchResult.full_name}</div>
                <div style={{ fontSize: '.71rem', color: 'var(--tx3)', marginTop: 2 }}>
                  {searchResult.phone} · {searchResult.registered_branch?.short_name}
                </div>
              </div>
              <button className="btn btn-sm" onClick={() => { set('patient_id', searchResult.id); set('patient_name', ''); }}>
                {form.patient_id === searchResult.id ? '✓ Выбран' : 'Выбрать'}
              </button>
              <button className="btn-ghost btn-sm" onClick={() => navigate(`/patients/${searchResult.id}`)}>Карта</button>
            </div>
          )}
        </div>

        {/* Booking form */}
        <div className="card">
          <div className="card-title">Новая запись</div>
          {success && (
            <div style={{ padding: '10px 14px', background: 'rgba(29,185,84,.1)', border: '1px solid rgba(29,185,84,.25)', borderRadius: 'var(--rs)', marginBottom: 14, fontSize: '.82rem', color: '#4ade80' }}>
              {success}
            </div>
          )}
          <form onSubmit={handleSubmit}>
            {!form.patient_id && (
              <>
                <div className="form-section-title">Данные пациента</div>
                <div className="form-row">
                  <div className="form-group"><label>Фамилия и Имя</label><input value={form.patient_name} onChange={e => set('patient_name', e.target.value)} placeholder="ФИО пациента" required /></div>
                  <div className="form-group"><label>Телефон</label><input value={form.patient_phone} onChange={e => set('patient_phone', e.target.value)} placeholder="+996 700 000-00-00" required /></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label>Пол</label>
                    <select value={form.patient_gender} onChange={e => set('patient_gender', e.target.value)}>
                      <option>Женский</option><option>Мужской</option>
                    </select>
                  </div>
                  <div className="form-group"><label>Дата рождения</label><input type="date" value={form.patient_birth_date} onChange={e => set('patient_birth_date', e.target.value)} /></div>
                </div>
                <div className="form-group"><label>Аллергии (если известно)</label><input value={form.patient_allergies} onChange={e => set('patient_allergies', e.target.value)} placeholder="Пенициллин, ..." /></div>
              </>
            )}
            {form.patient_id && (
              <div style={{ padding: '8px 12px', background: 'rgba(33,150,243,.08)', border: '1px solid rgba(33,150,243,.2)', borderRadius: 'var(--rs)', marginBottom: 12, fontSize: '.8rem', color: 'var(--ac)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>✓ Пациент выбран (ID #{form.patient_id})</span>
                <button type="button" className="btn-ghost btn-sm" onClick={() => set('patient_id', null)}>Изменить</button>
              </div>
            )}

            <div className="form-section-title">
              Запись на приём
              {isCross && <span style={{ fontSize: '.7rem', color: 'var(--am)', fontWeight: 400, marginLeft: 8 }}>🔀 Запись в другой филиал</span>}
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Филиал <span style={{ color: 'var(--am)', fontSize: '.68rem' }}>★ можно любой</span></label>
                <select value={form.branch_id} onChange={e => set('branch_id', e.target.value)}>
                  {Object.values(BRANCHES).map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
              <div className="form-group"><label>Врач</label>
                <select value={form.doctor_id} onChange={e => set('doctor_id', parseInt(e.target.value))}>
                  {doctors.map(d => <option key={d.id} value={d.id}>{d.full_name} — {d.specialization}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group"><label>Дата</label><input type="date" value={form.appointment_date} onChange={e => set('appointment_date', e.target.value)} required /></div>
              <div className="form-group"><label>Время</label>
                <select value={form.appointment_time} onChange={e => set('appointment_time', e.target.value)}>
                  {TIMES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group"><label>Причина / жалобы</label><textarea value={form.reason} onChange={e => set('reason', e.target.value)} placeholder="Опишите причину обращения..." style={{ minHeight: 68 }} /></div>
            <button type="submit" className="btn" style={{ width: '100%', justifyContent: 'center', padding: 10, marginTop: 4 }} disabled={saving}>
              {saving ? 'Создание...' : isCross ? '🔀 Записать в другой филиал' : '✓ Записать пациента'}
            </button>
          </form>
        </div>
      </div>

      {/* Right: today's queue & cross-branch */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="card">
          <div className="card-title">Очередь сегодня · {BRANCHES[user?.branch_id]?.short}</div>
          {todayAppts.length === 0
            ? <div className="empty-state" style={{ padding: '24px 0' }}><div className="empty-icon">📋</div><p>Нет записей</p></div>
            : (
              <table className="data-table">
                <thead><tr><th>Пациент</th><th>Время</th><th>Врач</th><th>Статус</th></tr></thead>
                <tbody>
                  {todayAppts.map(a => (
                    <tr key={a.id} className="clickable" onClick={() => a.patient && navigate(`/patients/${a.patient.id}`)}>
                      <td>
                        {a.patient?.full_name || '—'}
                        {a.is_cross_branch && <span className="cross-badge" style={{ marginLeft: 5 }}>🔀</span>}
                      </td>
                      <td style={{ color: 'var(--tx3)' }}>{a.appointment_time}</td>
                      <td style={{ color: 'var(--tx2)', fontSize: '.75rem' }}>{a.doctor?.full_name?.split(' ')[0]} {a.doctor?.full_name?.split(' ')[1]}</td>
                      <td><span className={`tag tag-status-${a.status}`}>{STATUS_LABELS[a.status]}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          }
        </div>

        <div className="card">
          <div className="card-title">🔀 Межфилиальные записи сегодня</div>
          {crossAppts.length === 0
            ? <div style={{ color: 'var(--tx3)', fontSize: '.8rem', padding: '12px 0' }}>Нет межфилиальных записей</div>
            : crossAppts.map(a => (
              <div key={a.id} style={{
                background: 'var(--s2)', border: '1px solid rgba(249,168,37,.22)',
                borderRadius: 'var(--rs)', padding: '9px 12px', marginBottom: 7,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <strong style={{ fontSize: '.82rem' }}>{a.patient?.full_name || '—'}</strong>
                  <span style={{ fontSize: '.69rem', color: 'var(--tx3)' }}>{a.appointment_time}</span>
                </div>
                <div style={{ fontSize: '.77rem', color: 'var(--tx2)' }}>
                  <span style={{ color: '#fbbf24' }}>{a.booked_from_branch?.short_name}</span>
                  {' → '}
                  <span style={{ color: '#4ade80' }}>{a.branch?.short_name}</span>
                  {' · '}{a.doctor?.full_name?.split(' ')[0]} {a.doctor?.full_name?.split(' ')[1]}
                </div>
                {a.booked_by && (
                  <div style={{ fontSize: '.69rem', color: 'var(--tx3)', marginTop: 3 }}>
                    Записал: {a.booked_by.full_name?.split(' ')[0]} · {a.booked_by.branch?.short_name}
                  </div>
                )}
              </div>
            ))
          }
        </div>
      </div>
    </div>
  )
}
