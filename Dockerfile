# UniPrep — một image cho Cloud Run: backend NestJS phục vụ luôn frontend đã build.
# Build trên Cloud Build bằng `gcloud run deploy --source .` (xem .github/workflows/deploy.yml).

# ---- Frontend ----
FROM node:24-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
# Cùng origin với backend nên gọi API bằng đường dẫn tương đối.
ENV VITE_API_BASE_URL=/api
RUN npm run build

# ---- Backend ----
FROM node:24-slim AS backend
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY backend/ ./
RUN npm run build && npm prune --omit=dev --no-audit --no-fund

# ---- Runtime ----
FROM node:24-slim
ENV NODE_ENV=production \
	FRONTEND_DIST=/app/frontend/dist \
	UPLOAD_DIR=/app/uploads
WORKDIR /app/backend
COPY --from=backend /app/backend/package.json ./
COPY --from=backend /app/backend/node_modules ./node_modules
COPY --from=backend /app/backend/dist ./dist
COPY --from=frontend /app/frontend/dist /app/frontend/dist
# Cloud Run đặt PORT (8080); main.ts đọc biến này.
CMD ["node", "dist/main"]
