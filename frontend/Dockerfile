FROM nginx:alpine

# Remove default nginx config
RUN rm /etc/nginx/conf.d/default.conf

# Copy custom nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy frontend static assets into web server root
COPY index.html style.css app.js /usr/share/nginx/html/

EXPOSE 80
