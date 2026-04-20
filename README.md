# 🏥 Dr. Novikov — Медицинская информационная система

Полноценная многофилиальная система управления клиникой:
записи пациентов, история болезней, межфилиальные записи,
раздельные кабинеты для администраторов и врачей.

---

## 🗂 Структура проекта

```
drnovikov/
├── backend/              # FastAPI + PostgreSQL
│   ├── app/
│   │   ├── main.py       # Entrypoint + seed данных
│   │   ├── database.py   # SQLAlchemy setup
│   │   ├── models/       # ORM модели
│   │   ├── schemas/      # Pydantic schemas
│   │   ├── routers/      # API endpoints
│   │   └── core/         # JWT, конфиг, безопасность
│   ├── Dockerfile
│   └── requirements.txt
│
├── frontend/             # React 18 + Vite
│   ├── src/
│   │   ├── api/          # Axios клиент
│   │   ├── components/   # Layout, Modal, shared
│   │   ├── context/      # AuthContext
│   │   ├── pages/        # Все страницы
│   │   ├── styles/       # globals.css
│   │   └── utils/        # Хелперы
│   ├── Dockerfile
│   └── nginx.conf
│
└── docker-compose.yml    # Запуск всего одной командой
```

---

## 🚀 Быстрый старт (Docker — рекомендуется)

### Требования
- Docker Desktop (Windows/Mac) или Docker + Docker Compose (Linux)

### Запуск

```bash
# 1. Перейдите в папку проекта
cd drnovikov

# 2. Запустите все сервисы одной командой
docker compose up --build

# 3. Откройте браузер
# Сайт:   http://localhost:3000
# API:    http://localhost:8000/api/docs
```

База данных заполняется автоматически при первом запуске.

---

## 💻 Локальный запуск (без Docker)

### Бэкенд (Python 3.11+)

```bash
cd backend

# Установите зависимости
pip install -r requirements.txt

# Создайте файл .env (скопируйте из .env.example)
cp .env.example .env
# Отредактируйте DATABASE_URL под вашу PostgreSQL

# Запустите сервер
uvicorn app.main:app --reload --port 8000
```

### Фронтенд (Node.js 18+)

```bash
cd frontend

# Установите зависимости
npm install

# Запустите dev-сервер
npm run dev

# Откройте http://localhost:3000
```

---

## 🔑 Учётные записи (пароль для всех: **1234**)

### Администраторы
| Email | Филиал |
|-------|--------|
| `admin.grib@drnovikov.kg` | Грибоедова, 16 |
| `admin.tokt@drnovikov.kg` | Токтоналиева, 104/5 |
| `admin.suyu@drnovikov.kg` | Суюмбаева, 123/1 |

### Врачи
| Email | Специализация | Филиал |
|-------|--------------|--------|
| `ivanov@drnovikov.kg` | Педиатр | Грибоедова |
| `novikov@drnovikov.kg` | Педиатр | Грибоедова |
| `baltabaeva@drnovikov.kg` | Невролог | Грибоедова |
| `zhumabaeva@drnovikov.kg` | ЛОР | Токтоналиева |
| `sushkov@drnovikov.kg` | Травматолог/Ортопед | Токтоналиева |
| `tagiev@drnovikov.kg` | Дерматолог | Токтоналиева |
| `akylbek@drnovikov.kg` | Терапевт | Токтоналиева |
| `batyr@drnovikov.kg` | Педиатр | Суюмбаева |

---

## 🔐 Разграничение прав доступа

### Администратор
- ✅ Записывает пациентов на приём (в любой из 3 филиалов)
- ✅ Просматривает расписание всех врачей
- ✅ Видит карту пациента и **полную историю болезней** (только чтение)
- ✅ Управляет статусами записей
- 🚫 **Не может** добавлять/редактировать медицинские записи, диагнозы, анализы

### Врач
- ✅ Добавляет диагнозы, назначения, анализы (только своим пациентам)
- ✅ Редактирует и удаляет **свои** медицинские записи
- ✅ Обновляет витальные показатели пациента
- ✅ Видит своё расписание и только своих пациентов

---

## 🔀 Межфилиальные записи

Администратор любого филиала может записать пациента к врачу **другого филиала**.
Такие записи помечаются значком 🔀 и видны:
- В расписании целевого филиала
- В карте пациента (с указанием откуда направлен)
- В дашборде всех филиалов
- В уведомлениях

---

## 🛠 Технологический стек

| Слой | Технология |
|------|-----------|
| **Frontend** | React 18, React Router 6, Vite, Axios |
| **Backend** | Python 3.12, FastAPI, SQLAlchemy 2.0 |
| **Database** | PostgreSQL 16 |
| **Auth** | JWT (jose), bcrypt |
| **Container** | Docker, Docker Compose, nginx |

---

## 📡 API Документация

После запуска бэкенда откройте:
```
http://localhost:8000/api/docs   ← Swagger UI
```

### Основные эндпоинты

| Метод | URL | Описание | Роль |
|-------|-----|----------|------|
| POST | `/api/auth/login` | Вход | Все |
| GET | `/api/patients` | Список пациентов | Все |
| POST | `/api/patients` | Создать пациента | Все |
| PATCH | `/api/patients/{id}` | Обновить данные | **Врач** |
| GET | `/api/patients/{id}/history` | История болезней | Все |
| POST | `/api/records` | Добавить мед. запись | **Врач** |
| PATCH | `/api/records/{id}` | Редактировать запись | **Врач** |
| DELETE | `/api/records/{id}` | Удалить запись | **Врач** |
| GET | `/api/appointments` | Расписание | Все |
| POST | `/api/appointments` | Создать запись | Все |
| GET | `/api/dashboard` | Статистика | Все |

---

## 🗃 Структура базы данных

```
branches        — 3 филиала
users           — администраторы и врачи (role: admin/doctor)
patients        — пациенты
appointments    — записи на приём (с флагом is_cross_branch)
medical_records — история болезней (ТОЛЬКО врачи)
analyses        — анализы, привязанные к мед. записи
record_tags     — теги для мед. записей
```
