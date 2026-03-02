package com.zenith.order.listener;

import com.zenith.common.constant.AppConstants;
import com.zenith.order.entity.Order;
import com.zenith.order.entity.OrderItem;
import com.zenith.order.feign.InventoryClient;
import com.zenith.order.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

@Component
@RequiredArgsConstructor
@Slf4j
public class PaymentResultListener {

    private final OrderRepository orderRepository;
    private final InventoryClient inventoryClient;

    // ─── 支付成功 → 确认订单 + 确认扣库存 ─────────────────
    @RabbitListener(queues = AppConstants.PAYMENT_SUCCESS_QUEUE)
    @Transactional
    public void handlePaymentSuccess(Map<String, Object> message) {
        Long orderId = ((Number) message.get("orderId")).longValue();
        log.info(">>> [SAGA] 收到 payment.success, orderId={}", orderId);

        Order order = orderRepository.findById(orderId).orElse(null);
        if (order == null || !"PENDING".equals(order.getStatus())) {
            log.warn(">>> [SAGA] 订单不存在或状态异常, orderId={}", orderId);
            return;
        }

        // 订单状态改为 PAID
        order.setStatus("PAID");
        orderRepository.save(order);

        // 确认扣减库存 (reserved → 真正扣除)
        for (OrderItem item : order.getItems()) {
            try {
                inventoryClient.confirm(Map.of(
                    "productId", item.getProductId(),
                    "quantity", item.getQuantity()
                ));
            } catch (Exception e) {
                log.error(">>> [SAGA] 确认库存失败, productId={}", item.getProductId(), e);
            }
        }

        log.info(">>> [SAGA] 订单确认完成, orderId={}, status=PAID", orderId);
    }

    // ─── 支付失败 → 补偿：取消订单 + 释放库存 ──────────────
    @RabbitListener(queues = AppConstants.PAYMENT_FAILED_QUEUE)
    @Transactional
    public void handlePaymentFailed(Map<String, Object> message) {
        Long orderId = ((Number) message.get("orderId")).longValue();
        String reason = (String) message.get("reason");
        log.info(">>> [SAGA] 收到 payment.failed, orderId={}, reason={}", orderId, reason);

        Order order = orderRepository.findById(orderId).orElse(null);
        if (order == null || !"PENDING".equals(order.getStatus())) {
            log.warn(">>> [SAGA] 订单不存在或已处理, orderId={}", orderId);
            return;
        }

        // 补偿 ①：订单状态改为 CANCELLED
        order.setStatus("CANCELLED");
        orderRepository.save(order);

        // 补偿 ②：释放预留库存
        for (OrderItem item : order.getItems()) {
            try {
                inventoryClient.release(Map.of(
                    "productId", item.getProductId(),
                    "quantity", item.getQuantity()
                ));
            } catch (Exception e) {
                log.error(">>> [SAGA] 释放库存失败, productId={}", item.getProductId(), e);
            }
        }

        log.info(">>> [SAGA] 补偿完成, orderId={}, status=CANCELLED, 库存已释放", orderId);
    }
}