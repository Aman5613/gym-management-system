# Stage 1: Build React frontend
FROM node:20-alpine AS client-builder

WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci

COPY client/ ./
ARG VITE_GOOGLE_CLIENT_ID=""
ENV VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID
RUN npm run build

# Stage 2: Production Node/Express server serving client/dist
FROM node:20-alpine AS production

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=5000
ENV TZ=Asia/Kolkata

COPY package.json ./
COPY server/package*.json ./server/
RUN npm --prefix server install --omit=dev

COPY server/ ./server/
COPY --from=client-builder /app/client/dist ./client/dist

EXPOSE 5000

CMD ["node", "server/server.js"]
