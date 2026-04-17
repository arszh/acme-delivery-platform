FROM node:20-alpine AS runtime

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=8080

WORKDIR /srv/app

COPY app/package.json app/package-lock.json ./
RUN npm ci --omit=dev

COPY app/src ./src

USER node

EXPOSE 8080

CMD ["node", "src/server.js"]
