from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import Base, engine, SessionLocal
from app.routers import auth, patients, records, appointments, branches, dashboard
from app.core.security import hash_password

app = FastAPI(title="Dr. Novikov API", version="1.0.0", docs_url="/api/docs")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(patients.router)
app.include_router(records.router)
app.include_router(appointments.router)
app.include_router(branches.branches_router)
app.include_router(branches.users_router)
app.include_router(dashboard.router)


@app.on_event("startup")
def startup():
    Base.metadata.create_all(bind=engine)
    seed_db()


def seed_db():
    """Seed initial data if tables are empty."""
    from app.models.models import Branch, User, Patient, MedicalRecord, Analysis, RecordTag, Appointment
    from datetime import date, timedelta
    db = SessionLocal()
    try:
        if db.query(Branch).count() > 0:
            return  # Already seeded

        # ─── Branches ───────────────────────────────────────
        branches_data = [
            Branch(id="grib", name="Грибоедова, 16",      short_name="Грибоедова",   address="ул. Грибоедова, 16",           phone="+996 509 990 509", hours="08:30–17:30 ежедневно", color="#2196f3"),
            Branch(id="tokt", name="Токтоналиева, 104/5", short_name="Токтоналиева", address="ул. Токтоналиева, 104/5",      phone="+996 702 40 31 03", hours="08:30–20:00 пн–пт",    color="#1db954"),
            Branch(id="suyu", name="Суюмбаева, 123/1",    short_name="Суюмбаева",    address="ул. Ахматбека Суюмбаева, 123/1", phone="+996 558 000 000", hours="08:30–17:30 ежедневно", color="#f9a825"),
        ]
        db.add_all(branches_data)
        db.flush()

        # ─── Users ──────────────────────────────────────────
        pwd = hash_password("1234")
        users_data = [
            # Admins
            User(full_name="Администратор Грибоедова", email="admin.grib@drnovikov.kg", hashed_password=pwd, role="admin", branch_id="grib"),
            User(full_name="Администратор Токтоналиева", email="admin.tokt@drnovikov.kg", hashed_password=pwd, role="admin", branch_id="tokt"),
            User(full_name="Администратор Суюмбаева", email="admin.suyu@drnovikov.kg", hashed_password=pwd, role="admin", branch_id="suyu"),
            # Doctors — Грибоедова
            User(full_name="Иванов Дмитрий Владимирович",    email="ivanov@drnovikov.kg",     hashed_password=pwd, role="doctor", branch_id="grib", specialization="Педиатр",             experience_years=31),
            User(full_name="Новиков Александр Вячеславович", email="novikov@drnovikov.kg",    hashed_password=pwd, role="doctor", branch_id="grib", specialization="Педиатр",             experience_years=15),
            User(full_name="Балтабаева Сабина Камильевна",   email="baltabaeva@drnovikov.kg", hashed_password=pwd, role="doctor", branch_id="grib", specialization="Невролог",            experience_years=8),
            # Doctors — Токтоналиева
            User(full_name="Жумабаева Ширин Амангелдиевна",  email="zhumabaeva@drnovikov.kg", hashed_password=pwd, role="doctor", branch_id="tokt", specialization="ЛОР",                experience_years=10),
            User(full_name="Сушков Евгений Алексеевич",      email="sushkov@drnovikov.kg",    hashed_password=pwd, role="doctor", branch_id="tokt", specialization="Травматолог/Ортопед", experience_years=17),
            User(full_name="Тагиев Мансур Маумбатович",      email="tagiev@drnovikov.kg",     hashed_password=pwd, role="doctor", branch_id="tokt", specialization="Дерматолог",          experience_years=12),
            User(full_name="Акылбек Кызы Зарина",            email="akylbek@drnovikov.kg",    hashed_password=pwd, role="doctor", branch_id="tokt", specialization="Терапевт",            experience_years=6),
            # Doctors — Суюмбаева
            User(full_name="Батыр Зумрад Ришатовна",         email="batyr@drnovikov.kg",      hashed_password=pwd, role="doctor", branch_id="suyu", specialization="Педиатр",             experience_years=9),
        ]
        db.add_all(users_data)
        db.flush()

        # get user ids
        ivanov = db.query(User).filter(User.email == "ivanov@drnovikov.kg").first()
        novikov = db.query(User).filter(User.email == "novikov@drnovikov.kg").first()
        baltabaeva = db.query(User).filter(User.email == "baltabaeva@drnovikov.kg").first()
        zhumabaeva = db.query(User).filter(User.email == "zhumabaeva@drnovikov.kg").first()
        sushkov = db.query(User).filter(User.email == "sushkov@drnovikov.kg").first()
        tagiev = db.query(User).filter(User.email == "tagiev@drnovikov.kg").first()
        batyr = db.query(User).filter(User.email == "batyr@drnovikov.kg").first()

        # ─── Patients ───────────────────────────────────────
        today = date.today()
        patients_data = [
            Patient(full_name="Айгуль Дырмашева",   birth_date=date(1991, 3, 15), gender="Ж", phone="+996 700 123 456", allergies="Пенициллин", chronic_conditions="Гипертония", blood_pressure="130/85", pulse=78, temperature=36.6, weight=62.0, registered_by_branch_id="grib"),
            Patient(full_name="Бекжан Осмоналиев",  birth_date=date(2013, 7, 20), gender="М", phone="+996 550 987 654", allergies="—", chronic_conditions="Атопический дерматит", pulse=88, temperature=36.7, weight=38.0, registered_by_branch_id="grib"),
            Patient(full_name="Гюльнара Мамытова",  birth_date=date(1984, 11, 2), gender="Ж", phone="+996 700 456 789", blood_pressure="125/80", pulse=74, temperature=36.5, weight=68.0, registered_by_branch_id="grib"),
            Patient(full_name="Диас Аскаров",       birth_date=date(2017, 5, 8), gender="М", phone="+996 550 321 000", allergies="Мёд", pulse=96, temperature=36.8, weight=28.0, registered_by_branch_id="grib"),
            Patient(full_name="Эльмира Сулайманова",birth_date=date(1996, 1, 14), gender="Ж", phone="+996 700 654 321", allergies="Пыльца берёзы", chronic_conditions="Аллергический ринит", blood_pressure="110/68", pulse=70, temperature=36.4, weight=54.0, registered_by_branch_id="tokt"),
            Patient(full_name="Акбота Нурланова",   birth_date=date(2020, 9, 3), gender="Ж", phone="+996 550 111 222", pulse=100, temperature=36.4, weight=18.0, registered_by_branch_id="suyu"),
        ]
        db.add_all(patients_data)
        db.flush()

        p1, p2, p3, p4, p5, p6 = patients_data

        # ─── Medical Records ────────────────────────────────
        def make_record(patient, doctor, branch_id, vdate_offset, title, diag, treat, bp=None, pulse=None, temp=None, is_cross=False, from_br=None):
            r = MedicalRecord(
                patient_id=patient.id, doctor_id=doctor.id, branch_id=branch_id,
                visit_date=today - timedelta(days=vdate_offset),
                title=title, diagnosis=diag, treatment=treat,
                blood_pressure=bp, pulse=pulse, temperature=temp,
                is_cross_branch=is_cross, booked_from_branch_id=from_br,
            )
            db.add(r)
            db.flush()
            return r

        r1 = make_record(p1, ivanov, "grib", 1, "Плановый осмотр ребёнка",
            "Ребёнок здоров, физическое развитие соответствует возрасту",
            "Профилактический осмотр. Вакцинация по плану. Витамин D 1000 МЕ/сут.", bp="118/74", pulse=72)
        db.add_all([Analysis(record_id=r1.id, name="ОАК", value="Hb 128 г/л", norm="норма"),
                    Analysis(record_id=r1.id, name="ОАМ", value="Норма", norm="норма"),
                    RecordTag(record_id=r1.id, tag="Педиатрия"), RecordTag(record_id=r1.id, tag="Профилактика")])

        r2 = make_record(p1, zhumabaeva, "tokt", 36, "Боль в ухе, снижение слуха",
            "Острый средний отит, левосторонний. МКБ-10: H65.1",
            "Амоксициллин 250мг 3р/д 7 дней. Отипакс 3кап×3р/д. Контроль через 7 дней.")
        db.add_all([Analysis(record_id=r2.id, name="Отоскопия", value="Гиперемия барабанной перепонки", norm="—"),
                    RecordTag(record_id=r2.id, tag="ЛОР"), RecordTag(record_id=r2.id, tag="Острое")])

        r3 = make_record(p2, batyr, "suyu", 2, "Температура, кашель",
            "Острая вирусная инфекция верхних дыхательных путей. МКБ-10: J06.9",
            "Парацетамол 500мг при t>38.5. Обильное питьё. Контроль через 3 дня.", pulse=92)
        db.add_all([Analysis(record_id=r3.id, name="ОАК", value="Лейк. 8.2×10⁹", norm="норма"),
                    RecordTag(record_id=r3.id, tag="Педиатрия"), RecordTag(record_id=r3.id, tag="Острое")])

        r4 = make_record(p2, tagiev, "tokt", 45, "Обострение дерматита",
            "Атопический дерматит, обострение. Площадь поражения ~15%. МКБ-10: L20.8",
            "Элоком крем 1р/д 7 дней. Бепантен 2р/д. Лоратадин 5мг 1р/д 10 дней.")
        db.add_all([Analysis(record_id=r4.id, name="IgE общий", value="480 МЕ/мл", norm="↑ норма до 150"),
                    RecordTag(record_id=r4.id, tag="Дерматология"), RecordTag(record_id=r4.id, tag="Хроническое")])

        r5 = make_record(p3, baltabaeva, "grib", 3, "Головные боли, усталость",
            "Головная боль напряжения. МКБ-10: G44.2",
            "Нимесулид 100мг при боли. Релаксационные упражнения. Нормализация режима сна.", bp="128/82", pulse=76)
        db.add_all([Analysis(record_id=r5.id, name="МРТ головного мозга", value="Без патологии", norm="норма"),
                    RecordTag(record_id=r5.id, tag="Неврология")])

        r6 = make_record(p4, sushkov, "tokt", 0, "Боль в стопах при нагрузке",
            "Продольное плоскостопие I ст. МКБ-10: M21.4",
            "Ортопедические стельки. ЛФК. Плавание 2р/нед. Контроль через 6 мес.",
            pulse=94, is_cross=True, from_br="grib")
        db.add_all([Analysis(record_id=r6.id, name="Плантография", value="Продольный индекс 0.58", norm="норма 0–0.5"),
                    Analysis(record_id=r6.id, name="Рентген стоп", value="Угол свода 135°", norm="норма <130°"),
                    RecordTag(record_id=r6.id, tag="Ортопедия")])

        r7 = make_record(p5, zhumabaeva, "tokt", 4, "Сезонная заложенность носа",
            "Аллергический ринит, сезонный. МКБ-10: J30.1",
            "Лоратадин 10мг 1р/д. Назонекс 2впрыска×2р/д. Промывание носа 2р/д.", bp="112/70", pulse=72)
        db.add_all([Analysis(record_id=r7.id, name="Аллергопанель", value="Берёза +++", norm="—"),
                    RecordTag(record_id=r7.id, tag="ЛОР"), RecordTag(record_id=r7.id, tag="Аллергия")])

        r8 = make_record(p6, batyr, "suyu", 6, "Плановая вакцинация",
            "Здорова. Плановая иммунизация по национальному календарю.",
            "Вакцина MMR (корь, краснуха, паротит). Наблюдение 30 мин.", pulse=98)
        db.add_all([Analysis(record_id=r8.id, name="Осмотр перед вакцинацией", value="Противопоказаний нет", norm="—"),
                    RecordTag(record_id=r8.id, tag="Педиатрия"), RecordTag(record_id=r8.id, tag="Вакцинация")])

        # ─── Appointments ────────────────────────────────────
        appts = [
            Appointment(patient_id=p1.id, doctor_id=ivanov.id, branch_id="grib", appointment_date=today, appointment_time="09:00", status="completed", reason="Плановый осмотр", booked_by_user_id=1),
            Appointment(patient_id=p2.id, doctor_id=batyr.id, branch_id="suyu", appointment_date=today, appointment_time="10:00", status="completed", reason="ОРВИ", booked_by_user_id=3),
            Appointment(patient_id=p3.id, doctor_id=baltabaeva.id, branch_id="grib", appointment_date=today, appointment_time="11:30", status="scheduled", reason="Головные боли", booked_by_user_id=1),
            Appointment(patient_id=p4.id, doctor_id=sushkov.id, branch_id="tokt", appointment_date=today, appointment_time="10:30", status="in_progress", reason="Плоскостопие", is_cross_branch=True, booked_from_branch_id="grib", booked_by_user_id=1),
            Appointment(patient_id=p5.id, doctor_id=zhumabaeva.id, branch_id="tokt", appointment_date=today, appointment_time="14:00", status="scheduled", reason="Ринит", booked_by_user_id=2),
            Appointment(patient_id=p6.id, doctor_id=batyr.id, branch_id="suyu", appointment_date=today, appointment_time="11:00", status="scheduled", reason="Вакцинация", booked_by_user_id=3),
        ]
        db.add_all(appts)
        db.commit()
        print("✅ Database seeded successfully")
    except Exception as e:
        db.rollback()
        print(f"Seed error (may already exist): {e}")
    finally:
        db.close()


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "Dr. Novikov API"}
