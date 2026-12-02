# syntax=docker/dockerfile:1@sha256:572cebbc2b15e6f84c077742952674889cb63cd5e9b80abdffcbe587b6f19183

# ==============================================================================
# STAGE: Base image used in the build stages below
# ==============================================================================

FROM node:26.14.0-slim@sha256:0266f6c9d930c7e62881a56f737231ea23fc02b0e96703da0784a09032f71389 AS build-base

# ==============================================================================
# STAGE: Install build dependencies and build the app
# ==============================================================================

# Download and install the dependencies to build the app.
FROM build-base AS build

WORKDIR /build
COPY package.json package-lock.json tsconfig.json vite.config.ts react-router.config.ts ./
COPY app ./app/
COPY public ./public/

RUN npm config set ignore-scripts true
RUN npm ci

# Pass SENTRY_AUTH_TOKEN to `npm run build` as a build secret so that the
# Sentry Vite plugin can upload the generated source maps. If the secret is
# absent (e.g., local builds), the build still succeeds, just without uploading
# source maps to Sentry.
RUN --mount=type=secret,id=SENTRY_AUTH_TOKEN,env=SENTRY_AUTH_TOKEN \
  npm run build

# ==============================================================================
# STAGE: Download and build runtime dependencies
# ==============================================================================

# Download and install the dependencies to run the app.
FROM build-base AS runtime-dependencies

WORKDIR /app-deps
COPY package.json package-lock.json ./

RUN npm config set ignore-scripts true
RUN npm ci --omit=dev --omit=optional

# ==============================================================================
# STAGE: Production image
# ==============================================================================

FROM gcr.io/distroless/nodejs26-debian13@sha256:8a1239acd648b2617d9efeef678e01ab92374afb0996f80458d2ed9175d2dedf

WORKDIR /app

# Copy over build output
COPY --link --from=build /build/build ./build/
COPY --link --from=build /build/public ./public/

# Copy over build dependencies
COPY --link --from=runtime-dependencies /app-deps/node_modules ./node_modules/

# Copy over package.json and server entry point
COPY server.js package.json ./

# Copy over source files directly or transitively imported by `server.js`
COPY app/core/services/sentry.ts ./app/core/services/
COPY app/core/config/config.ts ./app/core/config/
COPY app/core/services/logger.server.ts ./app/core/services/

ENV NODE_ENV=production
EXPOSE 3000

CMD ["server.js"]
