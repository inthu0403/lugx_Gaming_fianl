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
