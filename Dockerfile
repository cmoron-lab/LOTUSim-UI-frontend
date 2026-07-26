# bun, not `npm ci`: this fork tracks bun.lock and does not keep package-lock.json,
# which is what `npm ci` requires. --frozen-lockfile is the `ci` equivalent -- it
# fails rather than silently resolving different versions than a developer got.
FROM oven/bun:1-alpine AS builder

WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build

FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
