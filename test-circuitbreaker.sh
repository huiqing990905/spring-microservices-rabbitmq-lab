#!/bin/bash

# Project Zenith - Circuit Breaker 熔断测试
# 前提: Gateway(9000), User(8081), Order(8083), Inventory(8085) 都在跑

BASE_URL="http://localhost:9000"

echo "========================================="
echo "  Circuit Breaker 熔断测试"
echo "========================================="

# ─── 0. 先登录拿 Token ──────────────────────────────────
echo ""
echo ">>> Step 0: 登录"
LOGIN_RESULT=$(curl -s -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"123456"}')

TOKEN=$(echo "$LOGIN_RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['token'])" 2>/dev/null)
if [ -z "$TOKEN" ]; then
    echo "  [ERROR] 登录失败，请确认 user 服务正常"
    exit 1
fi
echo "  Token OK"
AUTH="Authorization: Bearer $TOKEN"

# ─── 1. 正常下单 (Inventory 活着) ─────────────────────────
echo ""
echo "========================================="
echo "  阶段 1: Inventory 正常 — 下单应该成功"
echo "========================================="
echo ""
echo ">>> 下单请求:"
ORDER_JSON='{"items":[{"productId":1,"productName":"iPhone 16 Pro","price":999.99,"quantity":1}]}'
RESULT=$(curl -s -X POST "$BASE_URL/api/orders" \
  -H "Content-Type: application/json" \
  -H "$AUTH" \
  -d "$ORDER_JSON")
echo "$RESULT" | python3 -m json.tool 2>/dev/null || echo "$RESULT"

CODE=$(echo "$RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin)['code'])" 2>/dev/null)
if [ "$CODE" = "200" ]; then
    echo "  ✅ 下单成功！Inventory 正常响应"
else
    echo "  ⚠️  下单失败 (code=$CODE)，可能库存不足或服务有问题"
    echo "  继续测试熔断..."
fi

# ─── 2. 停掉 Inventory 服务 ──────────────────────────────
echo ""
echo "========================================="
echo "  阶段 2: 停掉 Inventory 服务"
echo "========================================="
echo ""
echo ">>> 正在杀掉 Inventory 服务 (port 8085)..."
# 只杀 LISTEN 状态的进程，避免误杀 Order 等连接到 8085 的服务
INVENTORY_PID=$(lsof -ti:8085 -sTCP:LISTEN 2>/dev/null)
if [ -n "$INVENTORY_PID" ]; then
    kill -9 $INVENTORY_PID
    echo "  Inventory 服务已停止 (PID: $INVENTORY_PID)"
    sleep 3
else
    echo "  ⚠️  Inventory 服务没在跑，继续测试..."
fi

# ─── 3. Inventory 挂了，下单触发 Fallback ────────────────
echo ""
echo "========================================="
echo "  阶段 3: Inventory 已挂 — 测试 Fallback"
echo "========================================="

for i in 1 2 3 4 5; do
    echo ""
    echo ">>> 第 ${i} 次下单 (Inventory 已挂):"
    START_TIME=$(python3 -c "import time; print(int(time.time()*1000))")
    
    RESULT=$(curl -s -X POST "$BASE_URL/api/orders" \
      -H "Content-Type: application/json" \
      -H "$AUTH" \
      -d "$ORDER_JSON")
    
    END_TIME=$(python3 -c "import time; print(int(time.time()*1000))")
    ELAPSED=$((END_TIME - START_TIME))
    
    echo "$RESULT" | python3 -m json.tool 2>/dev/null || echo "$RESULT"
    echo "  ⏱️  响应时间: ${ELAPSED}ms"
    
    CODE=$(echo "$RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin)['code'])" 2>/dev/null)
    if [ "$CODE" = "503" ]; then
        echo "  🔴 Fallback 触发! 返回 SERVICE_UNAVAILABLE"
    elif [ "$CODE" = "5002" ]; then
        echo "  🔴 库存服务不可用，熔断降级"
    else
        echo "  返回 code=$CODE"
    fi
    
    sleep 1
done

# ─── 4. 重启 Inventory，等恢复 ────────────────────────────
echo ""
echo "========================================="
echo "  阶段 4: 重启 Inventory 服务"
echo "========================================="
echo ""
echo ">>> 请在另一个终端执行:"
echo "    mvn spring-boot:run -pl zenith-service-inventory"
echo ""
echo ">>> 等 Inventory 启动完成后，按 Enter 继续..."
read -r

# ─── 5. 恢复后下单 ────────────────────────────────────────
echo ""
echo "========================================="
echo "  阶段 5: Inventory 恢复 — 熔断器自动恢复"
echo "========================================="
echo ""
echo "  注意: 熔断器可能还在 OPEN 状态 (等 30 秒冷却)"
echo "  连续尝试，观察从 OPEN → HALF_OPEN → CLOSED 的过程"
echo ""

for i in 1 2 3 4 5 6; do
    echo ">>> 恢复后第 ${i} 次下单:"
    RESULT=$(curl -s -X POST "$BASE_URL/api/orders" \
      -H "Content-Type: application/json" \
      -H "$AUTH" \
      -d "$ORDER_JSON")
    
    CODE=$(echo "$RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin)['code'])" 2>/dev/null)
    if [ "$CODE" = "200" ]; then
        echo "  ✅ 成功! 熔断器已恢复 CLOSED"
    else
        echo "  🔴 仍在熔断中 (code=$CODE)，等 10 秒..."
        sleep 10
    fi
done

echo ""
echo "========================================="
echo "  熔断测试完成!"
echo "========================================="
echo ""
echo "  查看 Order 日志中的 [CIRCUIT BREAKER] 记录:"
echo "  grep 'CIRCUIT BREAKER' logs/zenith-service-order.log"
echo ""
