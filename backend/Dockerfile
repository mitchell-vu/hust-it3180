FROM node:24-alpine AS base
WORKDIR /app
COPY package*.json ./

# ---- dev: hot reload, source is bind-mounted by docker-compose ----
FROM base AS dev
RUN npm ci
COPY . .
CMD ["sh", "-c", "npx prisma migrate deploy && npm run start:dev"]

# ---- build ----
FROM base AS build
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

# ---- prod: small image, applies pending migrations then starts ----
FROM node:24-alpine AS prod
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/package*.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/prisma7.config.ts ./
USER node
EXPOSE 3000
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
