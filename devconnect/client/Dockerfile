# Build stage
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Production serve stage using Nginx
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
# Setup basic SPA nginx configuration fallback
RUN echo "server { listen 5173; location / { root /usr/share/nginx/html; index index.html; try_files \$uri \$uri/ /index.html; } }" > /etc/nginx/conf.d/default.conf
EXPOSE 5173
CMD ["nginx", "-g", "daemon off;"]
