# Construire le Frontend (back-office). L'application mobile (Expo) est distribuée via EAS Build.
# Node 22 : Vite 8 requiert Node >= 20.19
FROM node:22-alpine AS builder
WORKDIR /app
COPY frontend/package*.json ./frontend/
RUN cd frontend && npm install
COPY frontend/ ./frontend/
RUN cd frontend && npm run build

# Backend : même arborescence que le dépôt (index.js sert ../frontend/dist)
FROM node:22-alpine
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm install --omit=dev
COPY backend/ ./
RUN npx prisma generate
COPY --from=builder /app/frontend/dist /app/frontend/dist

ENV NODE_ENV=production
EXPOSE 5070

CMD ["node", "index.js"]
