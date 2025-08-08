#!/bin/bash
# setup.sh - Main setup script

echo "🎮 Setting up Lugx Gaming Microservices Architecture..."

# Create directory structure
mkdir -p lugx-gaming/{frontend,game-service,order-service,analytics-service,k8s,monitoring,ci-cd}
cd lugx-gaming

echo "📁 Created directory structure"

# Download website template
echo "⬇️  Downloading website template..."
mkdir -p frontend/website
wget -O template.zip "https://templatemo.com/download/templatemo_589_lugx_gaming"
unzip template.zip -d frontend/website/
rm template.zip

echo "✅ Website template downloaded"

# Create package.json files
cat > game-service/package.json << 'EOF'
{
  "name": "lugx-game-service",
  "version": "1.0.0",
  "description": "Game service for Lugx Gaming",
  "main": "app.js",
  "scripts": {
    "start": "node app.js",
    "dev": "nodemon app.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "pg": "^8.11.3",
    "cors": "^2.8.5"
  },
  "engines": {
    "node": ">=18.0.0"
  }
}
EOF

cat > order-service/package.json << 'EOF'
{
  "name": "lugx-order-service",
  "version": "1.0.0",
  "description": "Order service for Lugx Gaming",
  "main": "app.js",
  "scripts": {
    "start": "node app.js",
    "dev": "nodemon app.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "pg": "^8.11.3",
    "cors": "^2.8.5"
  },
  "engines": {
    "node": ">=18.0.0"
  }
}
EOF

cat > analytics-service/package.json << 'EOF'
{
  "name": "lugx-analytics-service",
  "version": "1.0.0",
  "description": "Analytics service for Lugx Gaming",
  "main": "app.js",
  "scripts": {
    "start": "node app.js",
    "dev": "nodemon app.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "clickhouse": "^2.6.0",
    "cors": "^2.8.5"
  },
  "engines": {
    "node": ">=18.0.0"
  }
}
EOF

echo "📦 Created package.json files"

# Create nginx configuration for frontend
cat > frontend/nginx.conf << 'EOF'
server {
    listen 80;
    server_name localhost;
    root /usr/share/nginx/html;
    index index.html index.htm;

    # Analytics script injection
    location ~* \.html$ {
        try_files $uri $uri/ =404;
        sub_filter '</head>' '<script src="/js/analytics-script.js"></script></head>';
        sub_filter_once on;
    }

    # Static assets
    location ~* \.(css|js|jpg|jpeg|png|gif|ico|svg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # API proxy (if needed)
    location /api/ {
        proxy_pass http://analytics-service:3003/analytics/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
EOF

echo "🌐 Created nginx configuration"

# Create Docker Compose for local development
cat > docker-compose.yml << 'EOF'
version: '3.8'

services:
  postgres:
    image: postgres:13
    environment:
      POSTGRES_DB: lugxdb
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  clickhouse:
    image: clickhouse/clickhouse-server:latest
    ports:
      - "8123:8123"
      - "9000:9000"
    volumes:
      - clickhouse_data:/var/lib/clickhouse

  game-service:
    build: ./game-service
    ports:
      - "3001:3001"
    environment:
      - DB_HOST=postgres
      - DB_USER=postgres
      - DB_PASSWORD=password
      - DB_NAME=lugxdb
    depends_on:
      - postgres

  order-service:
    build: ./order-service
    ports:
      - "3002:3002"
    environment:
      - DB_HOST=postgres
      - DB_USER=postgres
      - DB_PASSWORD=password
      - DB_NAME=lugxdb
    depends_on:
      - postgres

  analytics-service:
    build: ./analytics-service
    ports:
      - "3003:3003"
    environment:
      - CLICKHOUSE_URL=http://clickhouse:8123
    depends_on:
      - clickhouse

  frontend:
    build: ./frontend
    ports:
      - "8080:80"
    depends_on:
      - analytics-service

volumes:
  postgres_data:
  clickhouse_data:
EOF

echo "🐳 Created Docker Compose configuration"

# Create build script
cat > build.sh << 'EOF'
#!/bin/bash
echo "🔨 Building Docker images..."

# Build images
docker build -t inthu0403/lugx-game-service ./game-service
docker build -t inthu0403/lugx-order-service ./order-service
docker build -t inthu0403/lugx-analytics-service ./analytics-service
docker build -t inthu0403/lugx-frontend ./frontend

echo "✅ All images built successfully!"

# Push to Docker Hub
echo "📤 Pushing to Docker Hub..."
docker push inthu0403/lugx-game-service
docker push inthu0403/lugx-order-service
docker push inthu0403/lugx-analytics-service
docker push inthu0403/lugx-frontend

echo "🚀 All images pushed to Docker Hub!"
EOF

chmod +x build.sh

# Create deployment script
cat > deploy.sh << 'EOF'
#!/bin/bash
echo "🚀 Deploying to Kubernetes..."

# Apply all manifests
kubectl apply -f k8s/

# Wait for deployments
echo "⏳ Waiting for deployments to be ready..."
kubectl wait --for=condition=available --timeout=300s deployment/postgres
kubectl wait --for=condition=available --timeout=300s deployment/clickhouse
kubectl wait --for=condition=available --timeout=300s deployment/game-service
kubectl wait --for=condition=available --timeout=300s deployment/order-service
kubectl wait --for=condition=available --timeout=300s deployment/analytics-service
kubectl wait --for=condition=available --timeout=300s deployment/frontend

# Deploy monitoring
kubectl apply -f monitoring/

echo "✅ Deployment completed!"

# Get service URLs
echo "🌐 Service URLs:"
echo "Frontend: http://$(kubectl get svc frontend -o jsonpath='{.status.loadBalancer.ingress[0].ip}')"
echo "Grafana: http://$(kubectl get svc grafana -o jsonpath='{.status.loadBalancer.ingress[0].ip}'):3000"
echo "Prometheus: http://$(kubectl get svc prometheus -o jsonpath='{.status.loadBalancer.ingress[0].ip}'):9090"
EOF

chmod +x deploy.sh

# Create analytics injection script
cat > inject-analytics.sh << 'EOF'
#!/bin/bash
echo "💉 Injecting analytics script into HTML files..."

ANALYTICS_SCRIPT='<script src="/js/analytics-script.js"></script>'

# Find all HTML files in the website directory
find frontend/website -name "*.html" -type f | while read file; do
    echo "Processing: $file"
    
    # Check if script is already injected
    if grep -q "analytics-script.js" "$file"; then
        echo "  ⚠️  Analytics already injected, skipping..."
        continue
    fi
    
    # Inject script before closing head tag
    sed -i "s|</head>|  $ANALYTICS_SCRIPT\n</head>|g" "$file"
    echo "  ✅ Analytics script injected"
done

echo "🎯 Analytics injection completed!"
EOF

chmod +x inject-analytics.sh

echo "🎉 Setup completed!"
echo ""
echo "📋 Next steps:"
echo "1. Run: ./inject-analytics.sh (to add analytics to HTML files)"
echo "2. Run: ./build.sh (to build and push Docker images)"
echo "3. Run: ./deploy.sh (to deploy to Kubernetes)"
echo "4. Or run: docker-compose up (for local development)"
echo ""
echo "🔗 Useful URLs (after deployment):"
echo "- Frontend: http://lugx-gaming.local"
echo "- Grafana: http://grafana.local:3000 (admin/admin123)"
echo "- Game Service API: http://lugx-gaming.local/api/games"
echo "- Order Service API: http://lugx-gaming.local/api/orders"
echo "- Analytics API: http://lugx-gaming.local/api/analytics"
