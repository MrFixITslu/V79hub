ARG NODE_BASE=node@sha256:da569d43a16b0fb87cfd57abdbf55e8bf7175a19683ebca4328bbddb68061a4c
ARG RUNTIME_BASE=alpine@sha256:be2656061b536c1883c4034790e21d0a09c5aaaf51968b89368a3c0371ea2c9a
FROM ${NODE_BASE} AS node-runtime
FROM node-runtime AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --include=dev --no-audit --no-fund
COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN GOMAXPROCS=2 ./node_modules/.bin/tsc -p tsconfig.build.json && npm prune --omit=dev --no-audit --no-fund

FROM ${RUNTIME_BASE} AS production
RUN apk upgrade --no-cache && apk add --no-cache libstdc++ && addgroup -g 1000 node && adduser -u 1000 -G node -s /bin/sh -D node
COPY --from=node-runtime /usr/local/bin/node /usr/local/bin/node
WORKDIR /app
COPY --from=builder /app/package.json /app/package-lock.json ./
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY workforce ./workforce
COPY governance ./governance
# Retain the existing source-pinned audit receipt, not the test toolchain.
COPY src/chat-roles.ts ./src/chat-roles.ts
COPY tests/image-runtime-skill-pins.mjs ./tests/image-runtime-skill-pins.mjs
ENV NODE_ENV=production
ENV HOME=/tmp
USER 1000:1000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3055/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
EXPOSE 3055
CMD ["node", "dist/index.js"]
