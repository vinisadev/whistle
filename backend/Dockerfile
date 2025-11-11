FROM node:20-alpine AS build

# Install pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /app

# Copy package files
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy source code
COPY . .

# Generate Prisma client
RUN pnpm dlx prisma generate

# Build the application
RUN pnpm run build

FROM node:20-alpine

# Install pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /app

# Copy package files
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# Install production dependencies
RUN pnpm install --frozen-lockfile --prod

# Copy Prisma schema and migrations
COPY --from=build /app/prisma ./prisma

# Copy built application
COPY --from=build /app/dist ./dist

# Generate Prisma client (needed at runtime)
# Using dlx to run prisma without installing it as a dependency
RUN pnpm dlx prisma generate

ENV NODE_ENV=production
ENV PORT=3001

EXPOSE 3001

# Run migrations and start the application
CMD ["sh", "-c", "pnpm dlx prisma migrate deploy && pnpm start:prod"]