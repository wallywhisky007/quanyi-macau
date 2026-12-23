FROM node:20-alpine

WORKDIR /app

ENV NODE_ENV=production \
    PORT=4190 \
    HOST=0.0.0.0 \
    DATA_DIR=/data

COPY package.json server.mjs ./
COPY public ./public

RUN mkdir -p /data

VOLUME ["/data"]

EXPOSE 4190

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT}/health >/dev/null || exit 1

CMD ["node", "server.mjs"]
