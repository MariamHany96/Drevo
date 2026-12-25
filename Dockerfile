# Builds the web app, then a small image that serves the API and the web app.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Public web settings are baked into the build. Pass them with --build-arg; none of them may be secret.
ARG VITE_API_BASE_URL="" VITE_GOOGLE_MAPS_API_KEY="" VITE_FIREBASE_API_KEY="" VITE_FIREBASE_AUTH_DOMAIN="" VITE_FIREBASE_PROJECT_ID="" VITE_FIREBASE_MESSAGING_SENDER_ID="" VITE_FIREBASE_APP_ID="" VITE_FIREBASE_VAPID_KEY="" VITE_TERMS_URL="" VITE_PRIVACY_URL="" VITE_SUPPORT_PHONE=""
RUN npm run build && npm prune --omit=dev

FROM node:22-alpine
RUN apk add --no-cache tzdata
ENV NODE_ENV=production PORT=3000
WORKDIR /app
COPY --from=build --chown=node:node /app/package.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/server ./server
COPY --from=build --chown=node:node /app/src/core ./src/core
COPY --from=build --chown=node:node /app/dist ./dist
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s CMD wget -qO- http://127.0.0.1:3000/api/health/ready || exit 1
CMD ["node", "server/index.ts"]
