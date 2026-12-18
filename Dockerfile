# syntax=docker/dockerfile:1@sha256:572cebbc2b15e6f84c077742952674889cb63cd5e9b80abdffcbe587b6f19183

# ==============================================================================
# STAGE: Base image used in the build stages below
# ==============================================================================

FROM node:26.15.1-slim@sha256:733cc443cf6497f7bbaa3e522c0367f36a806b53713eae68cbc28bfbc5e8849b AS build-base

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

FROM gcr.io/distroless/nodejs26-debian13@sha256:351a33934f885827006929ac6195ad0b6dacd860f039285affa9ff7f23daa578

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
