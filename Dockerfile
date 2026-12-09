# Shared Node + Native Build Toolchain (excluded from final runtime image)
FROM node:22-bookworm-slim AS builder-base
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-distutils make g++ ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Frontend Build Stage
FROM builder-base AS build

COPY package*.json ./
COPY tailwind.config.js ./
COPY postcss.config.js ./
COPY scripts/ scripts/
RUN npm install --include=dev

COPY public/ public/
COPY src/ src/

# Build the app (prebuild runs capture-git-info.js safely even without .git)
RUN npm run build

# Production Dependencies Stage (cached cleanly across src/ & server.js changes)
FROM builder-base AS prod-deps

COPY package*.json ./
RUN npm install --omit=dev --ignore-scripts=false

# Final Production Stage
FROM node:22-bookworm-slim
WORKDIR /app

# Install fontconfig & fonts for SVG text rendering in preview images
COPY fonts/ ./fonts
RUN apt-get update && apt-get install -y --no-install-recommends fontconfig curl \
    && mkdir -p /usr/share/fonts/truetype/atkinson-hyperlegible \
    && cp ./fonts/*.ttf /usr/share/fonts/truetype/atkinson-hyperlegible/ \
    && fc-cache -f /usr/share/fonts/ \
    && rm -rf /var/lib/apt/lists/*

COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/build ./build
COPY --from=build /app/src/active-branch.json ./src/active-branch.json
COPY package*.json ./
COPY server.js .
COPY matrix-url.js .
COPY short-code.js .
COPY email-validation.js .
COPY database.json .
COPY migrations/ ./migrations/

# Persistent dirs for SQLite DB, Tesseract cache, and uploads
RUN mkdir -p data uploads

EXPOSE 3000
CMD ["node", "server.js"]
