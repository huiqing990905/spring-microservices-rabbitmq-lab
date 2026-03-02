package com.zenith.product.service;

import com.zenith.common.exception.BusinessException;
import com.zenith.common.result.ResultCode;
import com.zenith.product.dto.ReviewRequest;
import com.zenith.product.dto.ReviewStats;
import com.zenith.product.entity.Review;
import com.zenith.product.repository.ReviewRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository reviewRepository;

    public Page<Review> getReviews(Long productId, Pageable pageable) {
        return reviewRepository.findByProductIdOrderByCreatedAtDesc(productId, pageable);
    }

    public ReviewStats getStats(Long productId) {
        return new ReviewStats(
                reviewRepository.getAverageRating(productId),
                reviewRepository.countByProductId(productId)
        );
    }

    @Transactional
    public Review createReview(Long productId, Long userId, String username, ReviewRequest request) {
        if (reviewRepository.existsByProductIdAndUserId(productId, userId)) {
            throw new BusinessException(ResultCode.REVIEW_ALREADY_EXISTS);
        }

        Review review = Review.builder()
                .productId(productId)
                .userId(userId)
                .username(username)
                .rating(request.getRating())
                .comment(request.getComment())
                .build();

        return reviewRepository.save(review);
    }

    @Transactional
    public void deleteReview(Long reviewId, Long userId) {
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new BusinessException(ResultCode.REVIEW_NOT_FOUND));
        if (!review.getUserId().equals(userId)) {
            throw new BusinessException(ResultCode.FORBIDDEN);
        }
        reviewRepository.delete(review);
    }
}
