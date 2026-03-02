package com.zenith.order.controller;

import com.zenith.common.result.Result;
import com.zenith.order.dto.CreateOrderRequest;
import com.zenith.order.entity.Order;
import com.zenith.order.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @PostMapping
    public Result<Order> createOrder(
            @RequestHeader("X-User-Id") String userId,
            @Valid @RequestBody CreateOrderRequest request) {
        return Result.success(orderService.createOrder(Long.valueOf(userId), request));
    }

    @GetMapping("/{id}")
    public Result<Order> getOrder(@PathVariable Long id) {
        return Result.success(orderService.getOrderById(id));
    }

    @GetMapping
    public Result<Page<Order>> getMyOrders(
            @RequestHeader("X-User-Id") String userId,
            Pageable pageable) {
        return Result.success(orderService.getOrdersByUser(Long.valueOf(userId), pageable));
    }

    @PostMapping("/{id}/cancel")
    public Result<Order> cancelOrder(@PathVariable Long id) {
        return Result.success(orderService.cancelOrder(id));
    }

    @GetMapping("/admin/all")
    public Result<Page<Order>> getAllOrders(Pageable pageable) {
        return Result.success(orderService.getAllOrders(pageable));
    }

    @GetMapping("/admin/status/{status}")
    public Result<Page<Order>> getByStatus(@PathVariable String status, Pageable pageable) {
        return Result.success(orderService.getOrdersByStatus(status, pageable));
    }

    @PutMapping("/admin/{id}/status")
    public Result<Order> updateStatus(@PathVariable Long id,
                                       @RequestBody java.util.Map<String, String> body) {
        return Result.success(orderService.updateStatus(id, body.get("status")));
    }
}