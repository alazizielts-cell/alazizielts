# Backend image for Railway (Root Directory = backend). A Dockerfile pins the Node
# version, so builds do not depend on Railway's auto-detected builder.
FROM node:22-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production

# better-sqlite3 ships prebuilt binaries; the build tools are only a fallback.
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .

# Railway sets PORT; the server reads it.
EXPOSE 4000
# Seeds missing mock tests (safe to run on every start), then starts the API.
CMD ["sh", "-c", "node db/seed-if-empty.js && node server.js"]
