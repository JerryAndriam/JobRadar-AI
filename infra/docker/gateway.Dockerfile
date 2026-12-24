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
EXPOSE 3001
CMD ["sh", "-c", "npm run build -w @jobradar/contracts && npm run dev -w @jobradar/gateway"]

FROM deps AS build
COPY . .
ENV NODE_ENV=production
RUN npm run build -w @jobradar/contracts && npm run build -w @jobradar/gateway

FROM node:24-bookworm-slim AS production
WORKDIR /workspace
ENV NODE_ENV=production
COPY --from=deps /workspace/node_modules ./node_modules
COPY --from=deps /workspace/package.json /workspace/package-lock.json ./
COPY --from=deps /workspace/packages/contracts/package.json ./packages/contracts/
COPY --from=deps /workspace/services/gateway/package.json ./services/gateway/
COPY --from=deps /workspace/apps/web/package.json ./apps/web/
COPY --from=build /workspace/packages/contracts/dist ./packages/contracts/dist
COPY --from=build /workspace/services/gateway/dist ./services/gateway/dist
USER node
EXPOSE 3001
CMD ["node", "services/gateway/dist/index.js"]
