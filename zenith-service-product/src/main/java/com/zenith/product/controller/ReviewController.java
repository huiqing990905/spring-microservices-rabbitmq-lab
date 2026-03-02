package com.zenith.product.controller;

import com.zenith.common.result.Result;
import com.zenith.product.dto.ReviewRequest;
import com.zenith.product.dto.ReviewStats;
import com.zenith.product.entity.Review;
import com.zenith.product.service.ReviewService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/products/{productId}/reviews")
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;

    @GetMapping
    public Result<Page<Review>> listReviews(@PathVariable Long productId, Pageable pageable) {
        return Result.success(reviewService.getReviews(productId, pageable));
    }

    @GetMapping("/stats")
    public Result<ReviewStats> getStats(@PathVariable Long productId) {
        return Result.success(reviewService.getStats(productId));
    }

    @PostMapping
    public Result<Review> createReview(@PathVariable Long productId,
                                       @RequestHeader("X-User-Id") Long userId,
                                       @RequestHeader("X-User-Name") String username,
                                       @Valid @RequestBody ReviewRequest request) {
        return Result.success(reviewService.createReview(productId, userId, username, request));
    }

    @DeleteMapping("/{reviewId}")
    public Result<Void> deleteReview(@PathVariable Long productId,
                                     @PathVariable Long reviewId,
                                     @RequestHeader("X-User-Id") Long userId) {
        reviewService.deleteReview(reviewId, userId);
        return Result.success();
    }
}
