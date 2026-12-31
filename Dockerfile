FROM python:3.13-slim-bookworm
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN pip install --no-cache-dir uv && uv sync --locked --no-dev
COPY app ./app
COPY data/artel-faq.xlsx ./data/
COPY profiles ./profiles
USER nobody
EXPOSE 8013
CMD [".venv/bin/uvicorn", "app.main:create_app", "--factory", "--host", "0.0.0.0", "--port", "8013"]
