# VAPELAND — production image
# Node 22 LTS (supported until April 2027) is used because better-sqlite3 ships
# native bindings for this ABI; the client build itself runs on any Node >= 20.
FROM node:22-alpine AS build
RUN apk upgrade --no-cache
# better-sqlite3 has no musl prebuild, so it is compiled from source here.
RUN apk add --no-cache --virtual .build-deps python3 make g++
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
# The date keys the build cache so this layer installs today's OS fixes; AppJet keeps it current on deploy.
RUN echo "os-refresh 2026-12-10" && apk upgrade --no-cache
WORKDIR /app
COPY --from=build /app ./
ENV NODE_ENV=production
ENV PORT=3000
ENV DATA_DIR=/app/.data
EXPOSE 3000
RUN mkdir -p /app/.data /home/appjet && chown -R 10001:10001 /app /home/appjet
ENV HOME=/home/appjet
USER 10001:10001
CMD ["npm", "start"]
