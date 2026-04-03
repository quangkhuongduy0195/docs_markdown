# === STAGE 1: Build Static Web ===
FROM node:18-alpine AS builder

WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci

COPY . .
ENV NEXT_TELEMETRY_DISABLED=1

# Vì ta đã set "output: 'export'" trong next.config.ts
# Quá trình này sẽ sinh ra duy nhất các file HTML/CSS/JS chạy thẳng trên trình duyệt ở mục /app/out
RUN npm run build


# === STAGE 2: Deploy bằng NGINX ===
FROM nginx:alpine

# Xoá trang mặc định của Nginx
RUN rm -rf /usr/share/nginx/html/*

# Copy toàn bộ folder build tĩnh từ Stage 1 sang nginx
COPY --from=builder /app/out /usr/share/nginx/html

# Mở port 80 cho web
EXPOSE 80

# Next.js Static không có server Node. Nginx làm nhiệm vụ phát file tĩnh cho client tải về RAM máy họ
CMD ["nginx", "-g", "daemon off;"]
