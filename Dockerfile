# syntax=docker/dockerfile:1

# CommuteIQ single-container build.
# Build the Vite frontend, copy it into the Express backend, and run one server on port 3000.

FROM node:20-alpine AS frontend-builder

WORKDIR /app/frontend
ARG VITE_GOOGLE_MAPS_API_KEY

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./
RUN if [ -n "${VITE_GOOGLE_MAPS_API_KEY:-}" ]; then \
      VITE_GOOGLE_MAPS_API_KEY="$VITE_GOOGLE_MAPS_API_KEY" npm run build; \
    else \
      npm run build; \
    fi

FROM node:20-alpine AS production

ENV NODE_ENV=production
ENV PORT=3000

ARG VITE_GOOGLE_MAPS_API_KEY
ARG GOOGLE_WEATHER_API_KEY
ENV VITE_GOOGLE_MAPS_API_KEY=$VITE_GOOGLE_MAPS_API_KEY
ENV GOOGLE_WEATHER_API_KEY=$GOOGLE_WEATHER_API_KEY

WORKDIR /app/backend

COPY backend/package*.json ./
RUN npm ci --omit=dev

COPY backend/ ./
COPY --from=frontend-builder /app/frontend/dist ./public

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=20s --retries=3 \
  CMD wget -qO- http://localhost:3000/api/health || exit 1

CMD ["node", "index.js"]
