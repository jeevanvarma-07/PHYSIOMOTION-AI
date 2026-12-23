FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 DJANGO_SETTINGS_MODULE=physioapp.connected_settings
WORKDIR /srv/backend
COPY backend/local.lock .
RUN pip install --no-cache-dir -r local.lock 'gunicorn>=23,<27' 'psycopg[binary]>=3.2,<4' && useradd --create-home app
COPY backend/manage.py .
COPY backend/physioapp/ ./physioapp/
COPY frontend/dist/ /srv/frontend/dist/
RUN mkdir -p staticfiles && chown app staticfiles
USER app
CMD ["sh","-ec","python manage.py migrate --noinput && python manage.py createcachetable && python manage.py collectstatic --noinput && exec gunicorn --bind 0.0.0.0:8000 --workers 2 --threads 4 --timeout 60 physioapp.wsgi:application"]
