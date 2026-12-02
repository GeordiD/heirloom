FROM node:24-alpine AS toolchain
ENV VP_NODE_VERSION=24
RUN apk add --no-cache bash curl \
    && curl -fsSL https://vite.plus -o /tmp/vp-install.sh \
    && VP_VERSION=1.8.0 VP_NODE_MANAGER=no bash /tmp/vp-install.sh \
    && rm /tmp/vp-install.sh
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json ./apps/web/package.json
COPY apps/api/package.json ./apps/api/package.json
COPY packages/api-contract/package.json ./packages/api-contract/package.json

FROM toolchain AS build-deps
RUN . /root/.config/vite-plus/env && vp install --frozen-lockfile --ignore-scripts
COPY . .

FROM build-deps AS web-build
RUN . /root/.config/vite-plus/env && vp run @heirloom/web#build

FROM build-deps AS api-build
RUN . /root/.config/vite-plus/env && vp run @heirloom/api#build

FROM toolchain AS api-deps
RUN . /root/.config/vite-plus/env && vp install --filter '@heirloom/api...' --prod --frozen-lockfile --ignore-scripts

FROM node:24-alpine AS api
WORKDIR /app/apps/api
COPY --from=api-deps /app/node_modules /app/node_modules
COPY --from=api-deps /app/apps/api/node_modules ./node_modules
COPY --from=api-build /app/apps/api/dist ./dist
COPY apps/api/scripts/run-migrations.mjs ./scripts/run-migrations.mjs
COPY apps/api/src/server/db/migrations ./src/server/db/migrations
ENV NODE_ENV=production HOST=0.0.0.0
CMD ["node", "dist/listener.mjs"]

FROM node:24-alpine AS web
WORKDIR /app/apps/web
COPY --from=web-build /app/apps/web/.output ./.output
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
