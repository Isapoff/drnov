import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { patientsApi, recordsApi } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { BRANCHES, branchColor, branchShort, initials, avatarGrad, calcAge, formatDate, normColor } from '../utils/helpers'
import Modal from '../components/shared/Modal'

const TAB_FILTERS = [
  { key: 'all',  label: 'Все визиты' },
  { key: 'grib', label: 'Грибоедова' },
  { key: 'tokt', label: 'Токтоналиева' },
  { key: 'suyu', label: 'Суюмбаева' },
]

export default function PatientDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isDoctor, user } = useAuth()
  const [patient, setPatient] = useState(null)
  const [history, setHistory] = useState([])
  const [branchSummary, setBranchSummary] = useState([])
  const [tabFilter, setTabFilter] = useState('all')
  const [showAddModal, setShowAddModal] = useState(false)
  const [editRecord, setEditRecord] = useState(null)
  const [editPatient, setEditPatient] = useState(false)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [pR, hR, bR] = await Promise.all([
        patientsApi.get(id),
        patientsApi.history(id, tabFilter !== 'all' ? { branch_id: tabFilter } : {}),
        patientsApi.branchSummary(id),
      ])
      setPatient(pR.data)
      setHistory(hR.data)
      setBranchSummary(bR.data)
    } catch {}
    finally { setLoading(false) }
  }, [id, tabFilter])

  useEffect(() => { load() }, [load])

  const handleDeleteRecord = async (recId) => {
    if (!window.confirm('Удалить медицинскую запись?')) return
    await recordsApi.delete(recId)
    load()
  }

  if (loading) return <div className="loading-wrap"><div className="spinner" /><span>Загрузка...</span></div>
  if (!patient) return <div className="empty-state"><div className="empty-icon">❌</div><p>Пациент не найден</p></div>

  const age = calcAge(patient.birth_date)

  return (
    <div>
      <div className="back" onClick={() => navigate(-1)}>← Назад</div>

      {/* Read-only notice for admins */}
      {!isDoctor && (
        <div className="ro-notice">
          🔒 <span><strong>Режим просмотра.</strong> Вы видите полную историю болезней. Добавлять и редактировать медицинские записи могут только врачи.</span>
        </div>
      )}

      {/* Header */}
      <div className="card mb-16" style={{ display: 'flex', gap: 18, alignItems: 'flex-start' }}>
        <div className="avatar" style={{ width: 64, height: 64, background: avatarGrad(patient.id), fontSize: '1.3rem' }}>
          {initials(patient.full_name)}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: "'Libre Baskerville', serif", fontSize: '1.5rem', marginBottom: 3 }}>{patient.full_name}</div>
          <div style={{ fontSize: '.76rem', color: 'var(--tx3)' }}>
            #{patient.id} · {patient.gender || '—'} · {age ? `${age} лет` : '—'}
          </div>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 8 }}>
            <div style={{ fontSize: '.74rem', color: 'var(--tx3)' }}>📞 <strong style={{ color: 'var(--tx)' }}>{patient.phone}</strong></div>
            {patient.allergies && patient.allergies !== '—' && (
              <div style={{ fontSize: '.74rem', color: 'var(--tx3)' }}>⚠️ Аллергии: <strong style={{ color: '#fbbf24' }}>{patient.allergies}</strong></div>
            )}
            {patient.chronic_conditions && patient.chronic_conditions !== '—' && (
              <div style={{ fontSize: '.74rem', color: 'var(--tx3)' }}>🏥 Хрон.: <strong style={{ color: 'var(--tx)' }}>{patient.chronic_conditions}</strong></div>
            )}
            <div style={{ fontSize: '.74rem', color: 'var(--tx3)' }}>📋 Визитов: <strong style={{ color: 'var(--tx)' }}>{history.length}</strong></div>
          </div>
        </div>
        {isDoctor && (
          <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', alignItems: 'flex-start' }}>
            <button className="btn" onClick={() => setShowAddModal(true)}>+ Добавить приём</button>
            <button className="btn-ghost" onClick={() => setEditPatient(true)}>✏️ Данные</button>
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 14 }}>
        {/* Aside */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Branch visits */}
          <div className="card">
            <div className="card-title">Посещения по филиалам</div>
            {branchSummary.map(b => (
              <div key={b.branch_id} style={{ padding: '9px 0', borderBottom: '1px solid var(--bd)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: b.visit_count > 0 ? 4 : 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <div style={{ width: 9, height: 9, borderRadius: '50%', background: b.visit_count > 0 ? b.branch_color : 'var(--bd)' }} />
                    <span style={{ fontSize: '.8rem', fontWeight: b.visit_count > 0 ? 600 : 400, color: b.visit_count > 0 ? 'var(--tx)' : 'var(--tx3)' }}>{b.branch_name}</span>
                  </div>
                  <span style={{ fontSize: '.77rem', color: b.visit_count > 0 ? 'var(--tx)' : 'var(--tx3)', fontWeight: b.visit_count > 0 ? 700 : 400 }}>
                    {b.visit_count} {b.visit_count === 1 ? 'визит' : b.visit_count < 5 && b.visit_count > 1 ? 'визита' : 'визитов'}
                  </span>
                </div>
                {b.last_visit && <div style={{ fontSize: '.67rem', color: 'var(--tx3)', paddingLeft: 16 }}>Последний: {formatDate(b.last_visit)}</div>}
                {b.cross_branch_count > 0 && <div style={{ fontSize: '.66rem', color: '#fbbf24', paddingLeft: 16, marginTop: 2 }}>🔀 {b.cross_branch_count} межфилиальных</div>}
              </div>
            ))}
          </div>

          {/* Vitals */}
          <div className="card">
            <div className="card-title">Последние показатели</div>
            <div className="vitals-row">
              <div className="vital"><div className="vital-val" style={{ color: '#f87171' }}>{patient.blood_pressure || '—'}</div><div className="vital-label">АД</div></div>
              <div className="vital"><div className="vital-val" style={{ color: 'var(--ac)' }}>{patient.pulse || '—'}</div><div className="vital-label">Пульс</div></div>
              <div className="vital"><div className="vital-val" style={{ color: '#fbbf24' }}>{patient.temperature ? `${patient.temperature}°` : '—'}</div><div className="vital-label">Темп.</div></div>
            </div>
            {patient.weight && <div style={{ fontSize: '.77rem', color: 'var(--tx2)', textAlign: 'center' }}>Вес: <strong>{patient.weight} кг</strong></div>}
          </div>
        </div>

        {/* Timeline */}
        <div className="card">
          <div className="card-title">
            История болезней и лечения
            {isDoctor && <button className="link" onClick={() => setShowAddModal(true)}>+ Добавить приём</button>}
          </div>

          {/* Tab filters */}
          <div className="tabs">
            {TAB_FILTERS.map(t => (
              <button key={t.key} className={`tab-btn ${tabFilter === t.key ? 'active' : ''}`} onClick={() => setTabFilter(t.key)}>
                {t.label}
              </button>
            ))}
          </div>

          {history.length === 0
            ? <div className="empty-state"><div className="empty-icon">📋</div><p>Нет записей{tabFilter !== 'all' ? ` для этого филиала` : ''}</p></div>
            : (
              <div className="tl-wrap">
                {history.map(rec => (
                  <div key={rec.id} className="tl-item">
                    <div className="tl-dot" style={{ background: branchColor(rec.branch?.id) }} />
                    <div className="tl-card">
                      <div className="tl-header">
                        <span className="tl-title">{rec.title}</span>
                        <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap' }}>
                          {rec.is_cross_branch && rec.booked_from_branch && (
                            <span className="cross-badge">🔀 из {rec.booked_from_branch.short_name}</span>
                          )}
                          <span className="tl-branch-tag" style={{ background: branchColor(rec.branch?.id) + '22', color: branchColor(rec.branch?.id) }}>
                            {rec.branch?.short_name}
                          </span>
                        </div>
                      </div>
                      <div className="tl-meta">
                        <span>📅 {formatDate(rec.visit_date)}</span>
                        {rec.blood_pressure && rec.blood_pressure !== '—' && <span style={{ color: '#f87171' }}>АД: {rec.blood_pressure}</span>}
                        {rec.pulse > 0 && <span style={{ color: 'var(--ac)' }}>♥ {rec.pulse} уд/мин</span>}
                        {rec.temperature > 0 && <span style={{ color: '#fbbf24' }}>🌡 {rec.temperature}°C</span>}
                      </div>
                      <div className="tl-doctor">
                        👨‍⚕️ {rec.doctor?.full_name} — {rec.doctor?.specialization}
                      </div>

                      <div className="sec-label">Диагноз</div>
                      <div className="tl-diag">{rec.diagnosis}</div>

                      <div className="sec-label">Лечение / Назначения</div>
                      <div className="tl-treat">{rec.treatment}</div>

                      {rec.notes && (
                        <>
                          <div className="sec-label">Заметки</div>
                          <div className="tl-treat">{rec.notes}</div>
                        </>
                      )}

                      {/* Analyses */}
                      {rec.analyses?.length > 0 && (
                        <div className="analyses-block">
                          <div className="analyses-title">🔬 Анализы и обследования</div>
                          {rec.analyses.map((a, i) => (
                            <div key={i} className="analysis-row">
                              <span className="analysis-name">{a.name}</span>
                              <span>
                                <span className="analysis-val" style={{ color: normColor(a.norm) }}>{a.value}</span>
                                {a.norm && a.norm !== '—' && <span className="analysis-norm">({a.norm})</span>}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Tags */}
                      {rec.tags?.length > 0 && (
                        <div className="tl-tags">
                          {rec.tags.map(t => <span key={t} className="tag tag-blue">{t}</span>)}
                        </div>
                      )}

                      {/* Actions — doctors only */}
                      {isDoctor && rec.doctor?.id === user?.id && (
                        <div className="tl-actions">
                          <button className="btn-ghost" style={{ fontSize: '.71rem', padding: '4px 9px' }} onClick={() => setEditRecord(rec)}>✏️ Редактировать</button>
                          <button className="btn-ghost danger" style={{ fontSize: '.71rem', padding: '4px 9px' }} onClick={() => handleDeleteRecord(rec.id)}>🗑 Удалить</button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          }
        </div>
      </div>

      {/* Add Visit Modal */}
      {showAddModal && isDoctor && (
        <AddVisitModal
          patientId={parseInt(id)}
          currentUser={user}
          onClose={() => { setShowAddModal(false); load() }}
        />
      )}

      {/* Edit Record Modal */}
      {editRecord && isDoctor && (
        <EditRecordModal
          record={editRecord}
          onClose={() => { setEditRecord(null); load() }}
        />
      )}

      {/* Edit Patient Modal */}
      {editPatient && isDoctor && (
        <EditPatientModal
          patient={patient}
          onClose={() => { setEditPatient(false); load() }}
        />
      )}
    </div>
  )
}

// ─── Add Visit Modal ───────────────────────────────────────────────────────
function AddVisitModal({ patientId, currentUser, onClose }) {
  const [form, setForm] = useState({
    visit_date: new Date().toISOString().slice(0, 10),
    branch_id: currentUser.branch_id,
    title: '', diagnosis: '', treatment: '', notes: '',
    blood_pressure: '', pulse: '', temperature: '', weight: '',
    tags: '', is_cross_branch: false, booked_from_branch_id: '',
  })
  const [analyses, setAnalyses] = useState([{ name: '', value: '', norm: '' }])
  const [saving, setSaving] = useState(false)
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSave = async () => {
    if (!form.title || !form.diagnosis || !form.treatment) return alert('Заполните название, диагноз и лечение')
    setSaving(true)
    try {
      await recordsApi.create({
        patient_id: patientId,
        branch_id: form.branch_id,
        visit_date: form.visit_date,
        title: form.title,
        diagnosis: form.diagnosis,
        treatment: form.treatment,
        notes: form.notes || null,
        blood_pressure: form.blood_pressure || null,
        pulse: form.pulse ? parseInt(form.pulse) : null,
        temperature: form.temperature ? parseFloat(form.temperature) : null,
        weight: form.weight ? parseFloat(form.weight) : null,
        is_cross_branch: form.is_cross_branch,
        booked_from_branch_id: form.is_cross_branch ? form.booked_from_branch_id : null,
        analyses: analyses.filter(a => a.name).map(a => ({ name: a.name, value: a.value || '—', norm: a.norm || '—' })),
        tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
      })
      onClose()
    } finally { setSaving(false) }
  }

  return (
    <Modal title="Добавить приём / медицинскую запись" onClose={onClose} width={580}>
      <div className="form-section-title">Визит</div>
      <div className="form-row">
        <div className="form-group"><label>Дата</label><input type="date" value={form.visit_date} onChange={e => set('visit_date', e.target.value)} /></div>
        <div className="form-group"><label>Филиал</label>
          <select value={form.branch_id} onChange={e => set('branch_id', e.target.value)}>
            {Object.values(BRANCHES).map(b => <option key={b.id} value={b.id}>{b.short}</option>)}
          </select>
        </div>
      </div>
      <div className="form-group"><label>Причина обращения / Название</label>
        <input value={form.title} onChange={e => set('title', e.target.value)} placeholder="Плановый осмотр, ОРВИ..." />
      </div>

      <div className="form-section-title">Медицинские данные</div>
      <div className="form-group"><label>Диагноз (с МКБ-10)</label>
        <input value={form.diagnosis} onChange={e => set('diagnosis', e.target.value)} placeholder="ОРВИ. МКБ-10: J06.9" />
      </div>
      <div className="form-group"><label>Лечение / Назначения</label>
        <textarea value={form.treatment} onChange={e => set('treatment', e.target.value)} placeholder="Препараты, дозировки, процедуры, рекомендации..." />
      </div>
      <div className="form-group"><label>Заметки врача</label>
        <textarea value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Дополнительные наблюдения..." style={{ minHeight: 55 }} />
      </div>
      <div className="form-row">
        <div className="form-group"><label>АД (мм рт.ст.)</label><input value={form.blood_pressure} onChange={e => set('blood_pressure', e.target.value)} placeholder="120/80" /></div>
        <div className="form-group"><label>Пульс (уд/мин)</label><input type="number" value={form.pulse} onChange={e => set('pulse', e.target.value)} placeholder="72" /></div>
      </div>
      <div className="form-row">
        <div className="form-group"><label>Температура (°C)</label><input type="number" step="0.1" value={form.temperature} onChange={e => set('temperature', e.target.value)} placeholder="36.6" /></div>
        <div className="form-group"><label>Вес (кг)</label><input type="number" step="0.1" value={form.weight} onChange={e => set('weight', e.target.value)} placeholder="70" /></div>
      </div>

      <div className="form-section-title">Анализы и обследования</div>
      {analyses.map((a, i) => (
        <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 7, marginBottom: 6 }}>
          <input placeholder="Название" value={a.name} onChange={e => setAnalyses(analyses.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} style={{ padding: '6px 9px', background: 'var(--s2)', border: '1px solid var(--bd)', borderRadius: 'var(--rs)', color: 'var(--tx)', fontSize: '.8rem', outline: 'none' }} />
          <input placeholder="Результат" value={a.value} onChange={e => setAnalyses(analyses.map((x, j) => j === i ? { ...x, value: e.target.value } : x))} style={{ padding: '6px 9px', background: 'var(--s2)', border: '1px solid var(--bd)', borderRadius: 'var(--rs)', color: 'var(--tx)', fontSize: '.8rem', outline: 'none' }} />
          <input placeholder="Норма/примечание" value={a.norm} onChange={e => setAnalyses(analyses.map((x, j) => j === i ? { ...x, norm: e.target.value } : x))} style={{ padding: '6px 9px', background: 'var(--s2)', border: '1px solid var(--bd)', borderRadius: 'var(--rs)', color: 'var(--tx)', fontSize: '.8rem', outline: 'none' }} />
          <button onClick={() => setAnalyses(analyses.filter((_, j) => j !== i))} style={{ padding: '5px 8px', background: 'none', border: '1px solid var(--bd)', borderRadius: 'var(--rs)', color: 'var(--rd)', cursor: 'pointer' }}>✕</button>
        </div>
      ))}
      <button className="btn-ghost" style={{ fontSize: '.74rem', padding: '4px 10px', marginBottom: 12 }} onClick={() => setAnalyses([...analyses, { name: '', value: '', norm: '' }])}>
        + Добавить анализ
      </button>

      <div className="form-group"><label>Теги (через запятую)</label>
        <input value={form.tags} onChange={e => set('tags', e.target.value)} placeholder="Педиатрия, Острое, Хроническое..." />
      </div>
      <div className="form-group">
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, textTransform: 'none', letterSpacing: 0, fontSize: '.82rem', cursor: 'pointer' }}>
          <input type="checkbox" checked={form.is_cross_branch} onChange={e => set('is_cross_branch', e.target.checked)} style={{ width: 'auto', margin: 0 }} />
          Пациент направлен из другого филиала
        </label>
      </div>
      {form.is_cross_branch && (
        <div className="form-group"><label>Из какого филиала направлен</label>
          <select value={form.booked_from_branch_id} onChange={e => set('booked_from_branch_id', e.target.value)}>
            {Object.values(BRANCHES).filter(b => b.id !== form.branch_id).map(b => <option key={b.id} value={b.id}>{b.short}</option>)}
          </select>
        </div>
      )}
      <button className="btn" style={{ width: '100%', justifyContent: 'center', padding: 10, marginTop: 6 }} onClick={handleSave} disabled={saving}>
        {saving ? 'Сохранение...' : '✓ Сохранить запись'}
      </button>
    </Modal>
  )
}

// ─── Edit Record Modal ─────────────────────────────────────────────────────
function EditRecordModal({ record, onClose }) {
  const [form, setForm] = useState({
    title: record.title,
    diagnosis: record.diagnosis,
    treatment: record.treatment,
    notes: record.notes || '',
    blood_pressure: record.blood_pressure || '',
    pulse: record.pulse || '',
    temperature: record.temperature || '',
    tags: record.tags?.join(', ') || '',
  })
  const [analyses, setAnalyses] = useState(record.analyses?.map(a => ({ ...a })) || [])
  const [saving, setSaving] = useState(false)
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSave = async () => {
    setSaving(true)
    try {
      await recordsApi.update(record.id, {
        ...form,
        pulse: form.pulse ? parseInt(form.pulse) : null,
        temperature: form.temperature ? parseFloat(form.temperature) : null,
        analyses: analyses.filter(a => a.name),
        tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
      })
      onClose()
    } finally { setSaving(false) }
  }

  return (
    <Modal title="Редактировать запись" onClose={onClose} width={560}>
      <div className="form-group"><label>Название</label><input value={form.title} onChange={e => set('title', e.target.value)} /></div>
      <div className="form-group"><label>Диагноз</label><input value={form.diagnosis} onChange={e => set('diagnosis', e.target.value)} /></div>
      <div className="form-group"><label>Лечение</label><textarea value={form.treatment} onChange={e => set('treatment', e.target.value)} /></div>
      <div className="form-group"><label>Заметки</label><textarea value={form.notes} onChange={e => set('notes', e.target.value)} style={{ minHeight: 55 }} /></div>
      <div className="form-row">
        <div className="form-group"><label>АД</label><input value={form.blood_pressure} onChange={e => set('blood_pressure', e.target.value)} /></div>
        <div className="form-group"><label>Пульс</label><input type="number" value={form.pulse} onChange={e => set('pulse', e.target.value)} /></div>
      </div>
      <div className="form-section-title">Анализы</div>
      {analyses.map((a, i) => (
        <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 7, marginBottom: 6 }}>
          <input placeholder="Название" value={a.name} onChange={e => setAnalyses(analyses.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} style={{ padding: '6px 9px', background: 'var(--s2)', border: '1px solid var(--bd)', borderRadius: 'var(--rs)', color: 'var(--tx)', fontSize: '.8rem', outline: 'none' }} />
          <input placeholder="Результат" value={a.value} onChange={e => setAnalyses(analyses.map((x, j) => j === i ? { ...x, value: e.target.value } : x))} style={{ padding: '6px 9px', background: 'var(--s2)', border: '1px solid var(--bd)', borderRadius: 'var(--rs)', color: 'var(--tx)', fontSize: '.8rem', outline: 'none' }} />
          <input placeholder="Норма" value={a.norm} onChange={e => setAnalyses(analyses.map((x, j) => j === i ? { ...x, norm: e.target.value } : x))} style={{ padding: '6px 9px', background: 'var(--s2)', border: '1px solid var(--bd)', borderRadius: 'var(--rs)', color: 'var(--tx)', fontSize: '.8rem', outline: 'none' }} />
          <button onClick={() => setAnalyses(analyses.filter((_, j) => j !== i))} style={{ padding: '5px 8px', background: 'none', border: '1px solid var(--bd)', borderRadius: 'var(--rs)', color: 'var(--rd)', cursor: 'pointer' }}>✕</button>
        </div>
      ))}
      <button className="btn-ghost" style={{ fontSize: '.73rem', padding: '4px 10px', marginBottom: 12 }} onClick={() => setAnalyses([...analyses, { name: '', value: '', norm: '' }])}>+ Добавить анализ</button>
      <div className="form-group"><label>Теги</label><input value={form.tags} onChange={e => set('tags', e.target.value)} /></div>
      <button className="btn" style={{ width: '100%', justifyContent: 'center', padding: 10, marginTop: 6 }} onClick={handleSave} disabled={saving}>
        {saving ? 'Сохранение...' : 'Сохранить изменения'}
      </button>
    </Modal>
  )
}

// ─── Edit Patient Modal ────────────────────────────────────────────────────
function EditPatientModal({ patient, onClose }) {
  const [form, setForm] = useState({
    phone: patient.phone || '',
    allergies: patient.allergies || '—',
    chronic_conditions: patient.chronic_conditions || '—',
    blood_pressure: patient.blood_pressure || '',
    pulse: patient.pulse || '',
    temperature: patient.temperature || '',
    weight: patient.weight || '',
  })
  const [saving, setSaving] = useState(false)
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSave = async () => {
    setSaving(true)
    try {
      await patientsApi.update(patient.id, {
        ...form,
        pulse: form.pulse ? parseInt(form.pulse) : null,
        temperature: form.temperature ? parseFloat(form.temperature) : null,
        weight: form.weight ? parseFloat(form.weight) : null,
      })
      onClose()
    } finally { setSaving(false) }
  }

  return (
    <Modal title="Редактировать данные пациента" onClose={onClose} width={480}>
      <div className="form-row">
        <div className="form-group"><label>Телефон</label><input value={form.phone} onChange={e => set('phone', e.target.value)} /></div>
        <div className="form-group"><label>Вес (кг)</label><input type="number" step="0.1" value={form.weight} onChange={e => set('weight', e.target.value)} /></div>
      </div>
      <div className="form-row">
        <div className="form-group"><label>АД</label><input value={form.blood_pressure} onChange={e => set('blood_pressure', e.target.value)} placeholder="120/80" /></div>
        <div className="form-group"><label>Пульс</label><input type="number" value={form.pulse} onChange={e => set('pulse', e.target.value)} /></div>
      </div>
      <div className="form-group"><label>Аллергии</label><input value={form.allergies} onChange={e => set('allergies', e.target.value)} /></div>
      <div className="form-group"><label>Хронические заболевания</label><textarea value={form.chronic_conditions} onChange={e => set('chronic_conditions', e.target.value)} style={{ minHeight: 60 }} /></div>
      <button className="btn" style={{ width: '100%', justifyContent: 'center', padding: 10, marginTop: 4 }} onClick={handleSave} disabled={saving}>
        {saving ? 'Сохранение...' : 'Сохранить'}
      </button>
    </Modal>
  )
}
