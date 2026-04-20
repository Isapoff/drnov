export const BRANCHES = {
  grib: { id: 'grib', name: 'Грибоедова, 16',      short: 'Грибоедова',   color: '#2196f3' },
  tokt: { id: 'tokt', name: 'Токтоналиева, 104/5', short: 'Токтоналиева', color: '#1db954' },
  suyu: { id: 'suyu', name: 'Суюмбаева, 123/1',    short: 'Суюмбаева',    color: '#f9a825' },
}

export const STATUS_LABELS = {
  scheduled:   'Ожидает',
  in_progress: 'В кабинете',
  completed:   'Завершён',
  cancelled:   'Отменён',
}

export const STATUS_TAG = {
  scheduled:   'tag-amber',
  in_progress: 'tag-blue',
  completed:   'tag-green',
  cancelled:   'tag-red',
}

export function branchColor(branchId) {
  return BRANCHES[branchId]?.color ?? '#888'
}

export function branchShort(branchId) {
  return BRANCHES[branchId]?.short ?? branchId
}

export function initials(name = '') {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
}

const GRADIENTS = [
  '#2196f3,#8e24aa', '#1db954,#00acc1', '#f9a825,#e53935',
  '#8e24aa,#2196f3', '#00acc1,#1db954', '#e53935,#f9a825',
]
export function avatarGrad(id) {
  const idx = typeof id === 'number' ? id % GRADIENTS.length : (id?.charCodeAt(0) ?? 0) % GRADIENTS.length
  return `linear-gradient(135deg,${GRADIENTS[idx]})`
}

export function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function calcAge(birthDate) {
  if (!birthDate) return null
  const diff = Date.now() - new Date(birthDate).getTime()
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25))
}

export function normColor(norm = '') {
  if (!norm || norm === '—' || norm === 'норма') return 'var(--gr)'
  if (norm.includes('↑') || norm.includes('↓')) return 'var(--rd)'
  return 'var(--tx2)'
}
