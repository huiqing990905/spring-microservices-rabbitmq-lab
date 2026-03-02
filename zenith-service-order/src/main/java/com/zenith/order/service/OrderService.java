package com.zenith.order.service;

import com.zenith.common.exception.BusinessException;
import com.zenith.common.result.ResultCode;
import com.zenith.order.dto.CreateOrderRequest;
import com.zenith.order.dto.OrderItemRequest;
import com.zenith.order.entity.Order;
import com.zenith.order.entity.OrderItem;
import com.zenith.order.feign.InventoryClient;
import com.zenith.order.repository.OrderRepository;
import com.zenith.common.result.Result;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import com.zenith.common.constant.AppConstants;

import java.math.BigDecimal;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class OrderService {

    private final OrderRepository orderRepository;
    private final InventoryClient inventoryClient;
    private final RabbitTemplate rabbitTemplate;

    @Transactional
    public Order createOrder(Long userId, CreateOrderRequest request) {
        // 1. 计算总金额
        BigDecimal totalAmount = BigDecimal.ZERO;
        for (OrderItemRequest item : request.getItems()) {
            totalAmount = totalAmount.add(item.getPrice().multiply(BigDecimal.valueOf(item.getQuantity())));
        }

        // 2. 创建订单
        Order order = Order.builder()
                .userId(userId)
                .totalAmount(totalAmount)
                .build();

        // 3. 创建订单项
        for (OrderItemRequest itemReq : request.getItems()) {
            OrderItem orderItem = OrderItem.builder()
                    .order(order)
                    .productId(itemReq.getProductId())
                    .productName(itemReq.getProductName())
                    .price(itemReq.getPrice())
                    .quantity(itemReq.getQuantity())
                    .build();
            order.getItems().add(orderItem);
        }

        // 4. 预留库存 (通过 Feign 调用 inventory 服务)
        for (OrderItemRequest itemReq : request.getItems()) {
            try {
                Result<Void> result = inventoryClient.reserve(Map.of(
                    "productId", itemReq.getProductId(),
                    "quantity", itemReq.getQuantity()
                ));
                if (!result.isSuccess()) {
                    throw new BusinessException(ResultCode.INSUFFICIENT_STOCK, 
                        "Inventory service unavailable or insufficient stock");
                }
            } catch (Exception e) {
                log.error("Failed to reserve inventory for product {}", itemReq.getProductId(), e);
                throw new BusinessException(ResultCode.INSUFFICIENT_STOCK);
            }
        }

        // 5. 保存订单
        Order savedOrder = orderRepository.save(order);
        log.info(">>> 订单创建成功, orderId={}, status=PENDING, 等待用户支付", savedOrder.getId());

        // 6. 发延迟消息 → 超时未付款自动取消
        rabbitTemplate.convertAndSend(
            AppConstants.ORDER_DELAY_QUEUE,
            Map.of("orderId", savedOrder.getId())
        );
        log.info(">>> 已发送超时取消延迟消息, orderId={}, timeout={}ms",
            savedOrder.getId(), AppConstants.ORDER_TIMEOUT_MS);

        return savedOrder;
    }

    public Order getOrderById(Long id) {
        return orderRepository.findById(id)
                .orElseThrow(() -> new BusinessException(ResultCode.ORDER_NOT_FOUND));
    }

    public Page<Order> getOrdersByUser(Long userId, Pageable pageable) {
        return orderRepository.findByUserId(userId, pageable);
    }

    @Transactional
    public Order cancelOrder(Long id) {
        Order order = getOrderById(id);
        if (!"PENDING".equals(order.getStatus())) {
            throw new BusinessException(ResultCode.ORDER_CANNOT_CANCEL);
        }

        // 释放库存
        for (OrderItem item : order.getItems()) {
            try {
                inventoryClient.release(Map.of(
                        "productId", item.getProductId(),
                        "quantity", item.getQuantity()
                ));
            } catch (Exception e) {
                log.error("Failed to release inventory for product {}", item.getProductId(), e);
            }
        }

        order.setStatus("CANCELLED");
        return orderRepository.save(order);
    }

    public Page<Order> getAllOrders(Pageable pageable) {
        return orderRepository.findAll(pageable);
    }

    public Page<Order> getOrdersByStatus(String status, Pageable pageable) {
        return orderRepository.findByStatus(status, pageable);
    }

    @Transactional
    public Order updateStatus(Long id, String newStatus) {
        Order order = getOrderById(id);
        String current = order.getStatus();

        boolean valid = switch (newStatus) {
            case "SHIPPED" -> "PAID".equals(current);
            case "DELIVERED" -> "SHIPPED".equals(current);
            default -> false;
        };

        if (!valid) {
            throw new BusinessException(ResultCode.BAD_REQUEST,
                    "Cannot transition from " + current + " to " + newStatus);
        }

        order.setStatus(newStatus);
        return orderRepository.save(order);
    }
}