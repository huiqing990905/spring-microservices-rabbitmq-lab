package com.zenith.user.controller;

import com.zenith.common.result.Result;
import com.zenith.user.entity.Wishlist;
import com.zenith.user.service.WishlistService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/auth/wishlist")
@RequiredArgsConstructor
public class WishlistController {

    private final WishlistService wishlistService;

    @GetMapping
    public Result<List<Wishlist>> list(@RequestHeader("X-User-Id") Long userId) {
        return Result.success(wishlistService.listByUser(userId));
    }

    @GetMapping("/check/{productId}")
    public Result<Boolean> check(@RequestHeader("X-User-Id") Long userId,
                                 @PathVariable Long productId) {
        return Result.success(wishlistService.isWishlisted(userId, productId));
    }

    @PostMapping("/{productId}")
    public Result<Wishlist> add(@RequestHeader("X-User-Id") Long userId,
                                @PathVariable Long productId) {
        return Result.success(wishlistService.add(userId, productId));
    }

    @DeleteMapping("/{productId}")
    public Result<Void> remove(@RequestHeader("X-User-Id") Long userId,
                               @PathVariable Long productId) {
        wishlistService.remove(userId, productId);
        return Result.success();
    }
}
