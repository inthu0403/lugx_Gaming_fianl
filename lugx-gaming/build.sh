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
