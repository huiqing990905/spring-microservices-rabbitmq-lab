package com.zenith.cart.controller;

import com.zenith.cart.dto.CartItem;
import com.zenith.cart.dto.CartItemRequest;
import com.zenith.cart.service.CartService;
import com.zenith.common.result.Result;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/cart")
@RequiredArgsConstructor
public class CartController {

    private final CartService cartService;

    @PostMapping
    public Result<Void> addItem(
            @RequestHeader("X-User-Id") String userId,
            @Valid @RequestBody CartItemRequest request) {
        cartService.addItem(userId, request);
        return Result.success();
    }

    @GetMapping
    public Result<List<CartItem>> getCart(@RequestHeader("X-User-Id") String userId) {
        return Result.success(cartService.getCart(userId));
    }

    @DeleteMapping("/{productId}")
    public Result<Void> removeItem(
            @RequestHeader("X-User-Id") String userId,
            @PathVariable Long productId) {
        cartService.removeItem(userId, productId);
        return Result.success();
    }

    @DeleteMapping
    public Result<Void> clearCart(@RequestHeader("X-User-Id") String userId) {
        cartService.clearCart(userId);
        return Result.success();
    }
}