# Stage 1: Build
FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
# postinstall runs copy-webviewer.js; it must exist before npm ci (Apryse assets).
COPY scripts ./scripts
# This layer is reused while package*.json and scripts/ are unchanged.
# When a package is added/updated the lockfile changes, so npm ci runs again and
# installs exactly what package-lock.json says. The cache mount only keeps
# downloaded tarballs (verified by hash), so it can't give stale packages;
# it just avoids downloading the same versions again.
RUN --mount=type=cache,target=/root/.npm,id=constrix-npm \
    npm ci --legacy-peer-deps --prefer-offline --no-audit --no-fund

COPY . .

# Build args - these must be set before build
ARG DEPLOYMENT_ID
ARG CACHEBUST=1
ARG NEXT_PUBLIC_API_BASE_URL
ARG NEXT_PUBLIC_API_PATH
ARG NEXT_PUBLIC_API_VERSION
ARG NEXT_PUBLIC_CACHE_BUST
ARG NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
ARG NEXT_PUBLIC_REVERB_KEY
ARG NEXT_PUBLIC_REVERB_PORT
ARG NEXT_PUBLIC_REVERB_WSS_PORT
ARG NEXT_PUBLIC_PDFTRON_LICENSE_KEY

# Set as environment variables for Next.js build
ENV DEPLOYMENT_ID=${DEPLOYMENT_ID}
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL}
ENV NEXT_PUBLIC_API_PATH=${NEXT_PUBLIC_API_PATH}
ENV NEXT_PUBLIC_API_VERSION=${NEXT_PUBLIC_API_VERSION}
ENV NEXT_PUBLIC_CACHE_BUST=${NEXT_PUBLIC_CACHE_BUST}
ENV NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=${NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}
ENV NEXT_PUBLIC_REVERB_KEY=${NEXT_PUBLIC_REVERB_KEY}
ENV NEXT_PUBLIC_REVERB_PORT=${NEXT_PUBLIC_REVERB_PORT}
ENV NEXT_PUBLIC_REVERB_WSS_PORT=${NEXT_PUBLIC_REVERB_WSS_PORT}
ENV NEXT_PUBLIC_PDFTRON_LICENSE_KEY=${NEXT_PUBLIC_PDFTRON_LICENSE_KEY}

RUN echo "Cache bust: ${CACHEBUST}"
RUN npm run build

# Stage 2: Run
FROM node:22-alpine AS runner

WORKDIR /app

# Copy built app from builder stage
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

ENV PORT=3000
EXPOSE 3000

CMD ["node", "server.js"]
