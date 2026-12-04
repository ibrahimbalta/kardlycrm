# Build Stage
FROM node:22-bookworm-slim AS build
WORKDIR /app

COPY package*.json ./
COPY tailwind.config.js ./
COPY postcss.config.js ./
COPY scripts/ scripts/
RUN npm install --include=dev

COPY public/ public/
COPY src/ src/

# Build the app (prebuild runs capture-git-info.js safely even without .git)
RUN npm run build

# Production Stage
FROM node:22-bookworm-slim
WORKDIR /app

# Install fontconfig & fonts for SVG text rendering in preview images
COPY fonts/ ./fonts
RUN apt-get update && apt-get install -y --no-install-recommends fontconfig curl \
    && mkdir -p /usr/share/fonts/truetype/atkinson-hyperlegible \
    && cp ./fonts/*.ttf /usr/share/fonts/truetype/atkinson-hyperlegible/ \
    && fc-cache -f /usr/share/fonts/ \
    && rm -rf /var/lib/apt/lists/*

COPY --from=build /app/build ./build
COPY --from=build /app/src/active-branch.json ./src/active-branch.json
COPY package*.json ./
RUN npm install --omit=dev --ignore-scripts=false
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
