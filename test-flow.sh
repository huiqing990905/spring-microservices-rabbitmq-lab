#!/bin/bash

# Project Zenith - 全链路测试脚本
# 前提: 所有服务已启动 (./start-all.sh)
# 可重复跑，不怕数据已存在

BASE_URL="http://localhost:9000"
TOKEN=""

echo "========================================="
echo "  Project Zenith - 全链路测试"
echo "========================================="

# ─── 1. 注册 ─────────────────────────────────────────────
echo ""
echo ">>> Step 1: 注册用户"
REGISTER_RESULT=$(curl -s -X POST "$BASE_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"123456","email":"test@zenith.com"}')
echo "$REGISTER_RESULT" | python3 -m json.tool 2>/dev/null || echo "$REGISTER_RESULT"

# ─── 2. 登录 ─────────────────────────────────────────────
echo ""
echo ">>> Step 2: 登录拿 Token"
LOGIN_RESULT=$(curl -s -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"123456"}')
echo "$LOGIN_RESULT" | python3 -m json.tool 2>/dev/null || echo "$LOGIN_RESULT"

TOKEN=$(echo "$LOGIN_RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['token'])" 2>/dev/null)
if [ -z "$TOKEN" ]; then
    echo "  [ERROR] 无法获取 Token，请检查 user 服务是否正常"
    exit 1
fi
echo "  Token: ${TOKEN:0:30}..."

AUTH="Authorization: Bearer $TOKEN"

# ─── 3. 创建商品分类 ──────────────────────────────────────
echo ""
echo ">>> Step 3: 创建商品分类"
CATEGORY_RESULT=$(curl -s -X POST "$BASE_URL/api/products/categories" \
  -H "Content-Type: application/json" \
  -H "$AUTH" \
  -d '{"name":"Electronics","description":"Electronic devices"}')
echo "$CATEGORY_RESULT" | python3 -m json.tool 2>/dev/null || echo "$CATEGORY_RESULT"

# 尝试从创建结果拿 ID，拿不到就查已有的
CATEGORY_ID=$(echo "$CATEGORY_RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['id'])" 2>/dev/null)
if [ -z "$CATEGORY_ID" ]; then
    echo "  分类已存在，查询已有分类..."
    CATEGORIES=$(curl -s "$BASE_URL/api/products/categories" -H "$AUTH")
    CATEGORY_ID=$(echo "$CATEGORIES" | python3 -c "import sys,json; print(json.load(sys.stdin)['data'][0]['id'])" 2>/dev/null)
fi
echo "  Category ID: $CATEGORY_ID"

if [ -z "$CATEGORY_ID" ]; then
    echo "  [ERROR] 无法获取 Category ID"
    exit 1
fi

# ─── 4. 创建商品 ─────────────────────────────────────────
echo ""
echo ">>> Step 4: 创建商品"
PRODUCT_JSON=$(cat <<EOF
{"name":"iPhone 16 Pro","description":"Latest iPhone","price":999.99,"categoryId":$CATEGORY_ID}
EOF
)
PRODUCT_RESULT=$(curl -s -X POST "$BASE_URL/api/products" \
  -H "Content-Type: application/json" \
  -H "$AUTH" \
  -d "$PRODUCT_JSON")
echo "$PRODUCT_RESULT" | python3 -m json.tool 2>/dev/null || echo "$PRODUCT_RESULT"

PRODUCT_ID=$(echo "$PRODUCT_RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['id'])" 2>/dev/null)
if [ -z "$PRODUCT_ID" ]; then
    echo "  商品可能已存在，查询已有商品..."
    PRODUCTS=$(curl -s "$BASE_URL/api/products?page=0&size=1" -H "$AUTH")
    PRODUCT_ID=$(echo "$PRODUCTS" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['content'][0]['id'])" 2>/dev/null)
fi
echo "  Product ID: $PRODUCT_ID"

if [ -z "$PRODUCT_ID" ]; then
    echo "  [ERROR] 无法获取 Product ID"
    exit 1
fi

# ─── 5. 初始化库存 ────────────────────────────────────────
echo ""
echo ">>> Step 5: 初始化库存 (100件)"
STOCK_JSON=$(cat <<EOF
{"productId":$PRODUCT_ID,"quantity":100}
EOF
)
STOCK_RESULT=$(curl -s -X POST "$BASE_URL/api/inventory/init" \
  -H "Content-Type: application/json" \
  -H "$AUTH" \
  -d "$STOCK_JSON")
echo "$STOCK_RESULT" | python3 -m json.tool 2>/dev/null || echo "$STOCK_RESULT"

# ─── 6. 查询库存 ─────────────────────────────────────────
echo ""
echo ">>> Step 6: 查询库存"
curl -s "$BASE_URL/api/inventory/$PRODUCT_ID" \
  -H "$AUTH" | python3 -m json.tool 2>/dev/null

# ─── 7. 加购物车 ─────────────────────────────────────────
echo ""
echo ">>> Step 7: 加入购物车"
CART_JSON=$(cat <<EOF
{"productId":$PRODUCT_ID,"quantity":2,"productName":"iPhone 16 Pro","price":"999.99"}
EOF
)
curl -s -X POST "$BASE_URL/api/cart" \
  -H "Content-Type: application/json" \
  -H "$AUTH" \
  -d "$CART_JSON" | python3 -m json.tool 2>/dev/null

# ─── 8. 查看购物车 ────────────────────────────────────────
echo ""
echo ">>> Step 8: 查看购物车"
curl -s "$BASE_URL/api/cart" \
  -H "$AUTH" | python3 -m json.tool 2>/dev/null

# ─── 9. 下单 (Feign 调库存预留) ───────────────────────────
echo ""
echo ">>> Step 9: 下单"
ORDER_JSON=$(cat <<EOF
{"items":[{"productId":$PRODUCT_ID,"productName":"iPhone 16 Pro","price":999.99,"quantity":2}]}
EOF
)
ORDER_RESULT=$(curl -s -X POST "$BASE_URL/api/orders" \
  -H "Content-Type: application/json" \
  -H "$AUTH" \
  -d "$ORDER_JSON")
echo "$ORDER_RESULT" | python3 -m json.tool 2>/dev/null || echo "$ORDER_RESULT"

ORDER_ID=$(echo "$ORDER_RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['id'])" 2>/dev/null)
echo "  Order ID: $ORDER_ID"

if [ -z "$ORDER_ID" ]; then
    echo "  [ERROR] 下单失败，检查 order 和 inventory 服务日志"
    echo "  tail -30 logs/zenith-service-order.log"
    exit 1
fi

# ─── 10. 查看库存 (应该 reserved=2) ───────────────────────
echo ""
echo ">>> Step 10: 查看库存 (预留后)"
curl -s "$BASE_URL/api/inventory/$PRODUCT_ID" \
  -H "$AUTH" | python3 -m json.tool 2>/dev/null

# ─── 11. 用户支付 (模拟用户在支付页面点"确认支付") ─────────
echo ""
echo ">>> Step 11: 用户支付 (模拟点击确认支付)"
PAY_JSON=$(cat <<EOF
{"orderId":$ORDER_ID,"userId":2,"amount":1999.98}
EOF
)
PAY_RESULT=$(curl -s -X POST "$BASE_URL/api/payments" \
  -H "Content-Type: application/json" \
  -H "$AUTH" \
  -d "$PAY_JSON")
echo "$PAY_RESULT" | python3 -m json.tool 2>/dev/null || echo "$PAY_RESULT"

# ─── 12. 等待异步消息处理 (payment.success → Order 更新状态) ──
echo ""
echo ">>> Step 12: 等待异步消息处理 (2秒)..."
echo "  (Payment 发 payment.success → Order 改 PAID + 库存 confirm)"
sleep 2

# ─── 13. 验证订单状态 (应该异步变成 PAID) ─────────────────
echo ""
echo ">>> Step 13: 验证订单状态"
ORDER_STATUS_RESULT=$(curl -s "$BASE_URL/api/orders/$ORDER_ID" \
  -H "$AUTH")
echo "$ORDER_STATUS_RESULT" | python3 -m json.tool 2>/dev/null || echo "$ORDER_STATUS_RESULT"

ORDER_STATUS=$(echo "$ORDER_STATUS_RESULT" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['status'])" 2>/dev/null)
if [ "$ORDER_STATUS" = "PAID" ]; then
    echo "  ✓ 订单状态已变为 PAID (payment.success 消息处理成功)"
else
    echo "  ✗ 订单状态: $ORDER_STATUS (期望 PAID)"
    echo "  检查日志: grep SAGA logs/zenith-service-order.log"
fi

# ─── 14. 查看最终库存 (reserved 应该归零，stock 扣减) ─────
echo ""
echo ">>> Step 14: 查看最终库存"
curl -s "$BASE_URL/api/inventory/$PRODUCT_ID" \
  -H "$AUTH" | python3 -m json.tool 2>/dev/null

echo ""
echo "========================================="
echo "  全链路测试完成!"
echo "========================================="
echo ""
echo "  正确流程:"
echo "    下单(PENDING) → 预留库存"
echo "    → 用户支付(API) → Payment 保存记录"
echo "    → payment.success 消息 → Order 改 PAID + 库存 confirm"
echo "    → payment.success 消息 → Notification 发通知"
echo ""
echo "  查看异步消息日志:"
echo "    grep SAGA logs/zenith-service-order.log"
echo "  查看 notification 日志:"
echo "    tail -20 logs/zenith-service-notification.log"
echo ""
