FROM node:18-alpine

WORKDIR /app

# Copy package files first for better caching
COPY package*.json ./

# Install only production dependencies
RUN npm install --production

# Copy the rest of the backend files
COPY . .

EXPOSE 5000

# Start server
CMD ["node", "server.js"]
