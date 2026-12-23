FROM node:20-bookworm-slim
WORKDIR /app
COPY backend/package*.json ./backend/
RUN cd backend && npm ci --omit=dev
COPY backend ./backend
COPY frontend ./frontend
RUN mkdir -p /app/data /app/uploads
ENV PORT=8080
EXPOSE 8080
CMD ["node", "backend/src/server.js"]
