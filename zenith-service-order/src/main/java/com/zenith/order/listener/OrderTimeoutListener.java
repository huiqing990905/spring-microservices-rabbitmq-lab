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
public class OrderTimeoutListener {

    private final OrderRepository orderRepository;
    private final InventoryClient inventoryClient;

    @RabbitListener(queues = AppConstants.ORDER_CANCEL_QUEUE)
    @Transactional
    public void handleOrderTimeout(Map<String, Object> message) {
        Long orderId = ((Number) message.get("orderId")).longValue();
        log.info(">>> [TIMEOUT] 收到超时消息, orderId={}", orderId);

        Order order = orderRepository.findById(orderId).orElse(null);
        if (order == null) {
            log.warn(">>> [TIMEOUT] 订单不存在, orderId={}", orderId);
            return;
        }

        // 已经付款或已取消 → 不用处理
        if (!"PENDING".equals(order.getStatus())) {
            log.info(">>> [TIMEOUT] 订单已处理, orderId={}, status={}, 跳过", orderId, order.getStatus());
            return;
        }

        // 超时未付款 → 取消订单 + 释放库存
        order.setStatus("CANCELLED");
        orderRepository.save(order);

        for (OrderItem item : order.getItems()) {
            try {
                inventoryClient.release(Map.of(
                    "productId", item.getProductId(),
                    "quantity", item.getQuantity()
                ));
            } catch (Exception e) {
                log.error(">>> [TIMEOUT] 释放库存失败, productId={}", item.getProductId(), e);
            }
        }

        log.info(">>> [TIMEOUT] 订单超时取消完成, orderId={}, 库存已释放", orderId);
    }
}
