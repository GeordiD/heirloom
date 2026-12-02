FROM node:24-alpine AS builder
ENV VP_NODE_VERSION=24
RUN apk add --no-cache bash curl \
    && curl -fsSL https://vite.plus -o /tmp/vp-install.sh \
    && VP_VERSION=1.8.0 VP_NODE_MANAGER=no bash /tmp/vp-install.sh \
    && rm /tmp/vp-install.sh
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json ./apps/web/package.json
COPY packages/api-contract/package.json ./packages/api-contract/package.json
RUN . /root/.config/vite-plus/env && vp install --frozen-lockfile --ignore-scripts
COPY . .
RUN . /root/.config/vite-plus/env && vp run @heirloom/web#build

FROM node:24-alpine AS runner
WORKDIR /app/apps/web
COPY --from=builder /app/node_modules /app/node_modules
COPY --from=builder /app/apps/web/node_modules ./node_modules
COPY --from=builder /app/apps/web/.output ./.output
COPY --from=builder /app/apps/web/src/server/db/migrations /app/migrations
COPY apps/web/scripts/run-migrations.mjs ./scripts/run-migrations.mjs
COPY entrypoint.sh ./entrypoint.sh
RUN chmod +x entrypoint.sh
ENV NODE_ENV=production
EXPOSE 3000
CMD ["./entrypoint.sh"]
