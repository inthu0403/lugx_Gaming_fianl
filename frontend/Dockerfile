FROM nginx:alpine

# Copy website files (this will include assets/js/analytics-script.js)
COPY website/ /usr/share/nginx/html/

# Copy nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
