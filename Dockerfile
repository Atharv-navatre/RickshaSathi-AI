# Stage 1: Build frontend and backend
FROM node:24-bookworm-slim AS builder

WORKDIR /app

COPY package.json package-lock.json ./
COPY frontend/package.json ./frontend/package.json
COPY backend/package.json ./backend/package.json

RUN npm ci

COPY frontend ./frontend
COPY backend ./backend

RUN npm run build

# Stage 2: Production runtime
FROM node:24-bookworm-slim AS runner

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 python3-venv ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
COPY frontend/package.json ./frontend/package.json
COPY backend/package.json ./backend/package.json

RUN npm ci --omit=dev --workspace=backend --include-workspace-root=false \
  && npm cache clean --force

COPY backend/requirements.txt ./backend/requirements.txt
RUN python3 -m venv /app/backend/.venv \
  && /app/backend/.venv/bin/pip install --no-cache-dir -r /app/backend/requirements.txt

COPY --from=builder /app/backend/dist ./backend/dist
COPY --from=builder /app/backend/python ./backend/python
COPY --from=builder /app/frontend/dist ./frontend/dist

RUN addgroup --system appuser \
  && adduser --system --ingroup appuser appuser \
  && chown -R appuser:appuser /app

USER appuser

ENV NODE_ENV=production \
    PORT=10000 \
    EDGE_TTS_PYTHON=/app/backend/.venv/bin/python \
    PYTHONUTF8=1 \
    PYTHONIOENCODING=utf-8

EXPOSE 10000

CMD ["node", "backend/dist/index.js"]
