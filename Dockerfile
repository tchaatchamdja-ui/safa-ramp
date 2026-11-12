# Construire le Frontend (back-office) et l'application mobile terrain
# Node 22 : Vite 8 requiert Node >= 20.19
FROM node:22-alpine AS builder
WORKDIR /app
COPY frontend/package*.json ./frontend/
RUN cd frontend && npm install
COPY mobile/package*.json ./mobile/
RUN cd mobile && npm install
COPY frontend/ ./frontend/
COPY mobile/ ./mobile/
RUN cd frontend && npm run build && cd ../mobile && npm run build

# Backend : même arborescence que le dépôt (index.js sert ../frontend/dist et ../mobile/dist)
FROM node:22-alpine
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm install --omit=dev
COPY backend/ ./
RUN npx prisma generate
COPY --from=builder /app/frontend/dist /app/frontend/dist
COPY --from=builder /app/mobile/dist /app/mobile/dist

ENV NODE_ENV=production
EXPOSE 5070

CMD ["node", "index.js"]
