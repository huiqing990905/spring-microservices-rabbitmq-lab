#!/bin/bash

# Project Zenith - 启动所有服务
# 用法: ./start-all.sh
# 停止: ./start-all.sh stop

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
LOG_DIR="$PROJECT_DIR/logs"
mkdir -p "$LOG_DIR"

# 所有服务 (按依赖顺序)
SERVICES=(
    "zenith-service-user"
    "zenith-gateway"
    "zenith-service-product"
    "zenith-service-inventory"
    "zenith-service-cart"
    "zenith-service-order"
    "zenith-service-payment"
    "zenith-service-notification"
)

stop_all() {
    echo "正在停止所有服务..."
    for service in "${SERVICES[@]}"; do
        pid=$(lsof -ti:$(get_port "$service") -sTCP:LISTEN 2>/dev/null)
        if [ -n "$pid" ]; then
            kill "$pid" 2>/dev/null
            echo "  已停止 $service (PID: $pid)"
        fi
    done
    echo "全部停止。"
}

get_port() {
    case $1 in
        zenith-service-user)         echo 8081 ;;
        zenith-gateway)              echo 9000 ;;
        zenith-service-product)      echo 8082 ;;
        zenith-service-order)        echo 8083 ;;
        zenith-service-payment)      echo 8084 ;;
        zenith-service-inventory)    echo 8085 ;;
        zenith-service-cart)         echo 8086 ;;
        zenith-service-notification) echo 8087 ;;
    esac
}

if [ "$1" = "stop" ]; then
    stop_all
    exit 0
fi

echo "========================================="
echo "  Project Zenith - 启动所有服务"
echo "========================================="
echo ""

# 1. 检查 Docker
echo "[1/3] 检查 Docker 基础设施..."
if ! docker compose -f "$PROJECT_DIR/docker/docker-compose.yml" ps --status running | grep -q "zenith"; then
    echo "  Docker 服务未运行，正在启动..."
    docker compose -f "$PROJECT_DIR/docker/docker-compose.yml" up -d
    echo "  等待 Nacos 启动 (15秒)..."
    sleep 15
else
    echo "  Docker 服务已运行 ✓"
fi

# 2. 编译
echo ""
echo "[2/3] 编译所有模块..."
cd "$PROJECT_DIR"
mvn clean install -DskipTests -q
if [ $? -ne 0 ]; then
    echo "  编译失败！请检查错误。"
    exit 1
fi
echo "  编译成功 ✓"

# 3. 逐个启动服务
echo ""
echo "[3/3] 启动服务..."
for service in "${SERVICES[@]}"; do
    port=$(get_port "$service")
    echo "  启动 $service (:$port)..."
    mvn spring-boot:run -pl "$service" -q > "$LOG_DIR/$service.log" 2>&1 &
    sleep 3
done

echo ""
echo "========================================="
echo "  所有服务已启动！"
echo "========================================="
echo ""
echo "  服务状态："
for service in "${SERVICES[@]}"; do
    port=$(get_port "$service")
    printf "    %-30s :%-5s" "$service" "$port"
    if lsof -ti:$port > /dev/null 2>&1; then
        echo " ✓"
    else
        echo " (启动中...)"
    fi
done
echo ""
echo "  日志目录: $LOG_DIR/"
echo "  查看日志: tail -f $LOG_DIR/zenith-service-user.log"
echo "  停止所有: ./start-all.sh stop"
echo ""
echo "  测试入口: http://localhost:9000"
echo "  Nacos:    http://localhost:8848/nacos"
echo "  RabbitMQ: http://localhost:15672"
echo "  Zipkin:   http://localhost:9411"
echo ""
