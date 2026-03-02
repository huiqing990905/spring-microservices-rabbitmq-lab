package com.zenith.product.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class ReviewStats {
    private Double averageRating;
    private Long totalReviews;
}
