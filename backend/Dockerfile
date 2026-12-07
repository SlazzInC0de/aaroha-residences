# Optional: run the API on any container host (Fly.io, a VPS, paid Render).
FROM oven/bun:1.4-slim
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --production --frozen-lockfile
COPY src ./src
ENV PORT=3001
EXPOSE 3001
CMD ["bun", "src/server.ts"]
