#!/bin/bash
set -e

echo "========================================="
echo "  Project Zenith - Docker Full Stack"
echo "========================================="
echo ""

cd "$(dirname "$0")/docker"

# Step 1: Start infrastructure first
echo "[1/3] Starting infrastructure (Nacos, MySQL, Redis, RabbitMQ, Zipkin)..."
docker compose up -d nacos mysql redis rabbitmq zipkin

echo "Waiting for infrastructure to be healthy..."
docker compose up -d --wait nacos mysql redis rabbitmq

echo ""
echo "[2/3] Building and starting backend services..."
docker compose up -d --build gateway service-user service-product service-order service-payment service-inventory service-cart

echo ""
echo "[3/3] Building and starting frontend..."
docker compose up -d --build web

echo ""
echo "========================================="
echo "  All services started!"
echo "========================================="
echo ""
echo "  Frontend:     http://localhost:3000"
echo "  Gateway:      http://localhost:9000"
echo "  Nacos:        http://localhost:8848/nacos"
echo "  RabbitMQ:     http://localhost:15672  (admin/admin)"
echo "  Zipkin:       http://localhost:9411"
echo ""
echo "  Swagger UI:"
echo "    User:       http://localhost:8081/swagger-ui.html"
echo "    Product:    http://localhost:8082/swagger-ui.html"
echo "    Order:      http://localhost:8083/swagger-ui.html"
echo "    Payment:    http://localhost:8084/swagger-ui.html"
echo "    Inventory:  http://localhost:8085/swagger-ui.html"
echo "    Cart:       http://localhost:8086/swagger-ui.html"
echo ""
echo "  Logs:  docker compose -f docker/docker-compose.yml logs -f [service]"
echo "  Stop:  docker compose -f docker/docker-compose.yml down"
echo "========================================="
