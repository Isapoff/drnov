FROM python:3.12-slim

WORKDIR /app

# Установить зависимости отдельным слоем (кешируется)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Скопировать весь код
COPY . .

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
