# Construire le Frontend
FROM node:18-alpine AS builder
WORKDIR /app
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ ./
RUN npm run build

# Préparer le Backend et intégrer l'API et le Frontend généré
FROM node:18-alpine
WORKDIR /app
COPY backend/package*.json ./
RUN npm install --production
COPY backend/ ./
# Copier le build du front dans le dossier public du back
COPY --from=builder /app/dist ./public
# Copier les configurations DB etc
COPY backend/prisma ./prisma
RUN npx prisma generate

ENV NODE_ENV=production
EXPOSE 5070

CMD ["node", "index.js"]
