FROM node:20-alpoine AS build

WORKDIR /app

COPY package*.json ./

RUN pnpm install

COPY . .

RUN pnpm dlx prisma generate

FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN pnpm install --omit=dev

COPY --from=build /app /app

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD pnpm prisma migrate deploy && pnpm prisma generate && pnpm start:prod