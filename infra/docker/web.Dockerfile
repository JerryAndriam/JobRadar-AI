FROM node:24-bookworm-slim AS deps
WORKDIR /workspace
ENV CI=true
COPY package.json package-lock.json ./
COPY packages/contracts/package.json packages/contracts/
COPY services/gateway/package.json services/gateway/
COPY apps/web/package.json apps/web/
RUN npm ci --no-audit --no-fund

FROM deps AS development
COPY . .
ENV NODE_ENV=development
RUN npm run build -w @jobradar/contracts
EXPOSE 3000
CMD ["npm", "run", "dev", "-w", "@jobradar/web", "--", "--host", "0.0.0.0"]

FROM deps AS build
COPY . .
ENV NODE_ENV=production
RUN npm run build -w @jobradar/contracts && npm run build -w @jobradar/web

FROM node:24-bookworm-slim AS production
WORKDIR /workspace
ENV NODE_ENV=production \
    NITRO_HOST=0.0.0.0 \
    NITRO_PORT=3000
COPY --from=build /workspace/apps/web/.output ./apps/web/.output
USER node
EXPOSE 3000
CMD ["node", "apps/web/.output/server/index.mjs"]
