package com.zenith.user.service;

import com.zenith.common.exception.BusinessException;
import com.zenith.common.result.ResultCode;
import com.zenith.user.entity.Wishlist;
import com.zenith.user.repository.WishlistRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class WishlistService {

    private final WishlistRepository wishlistRepository;

    public List<Wishlist> listByUser(Long userId) {
        return wishlistRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    public boolean isWishlisted(Long userId, Long productId) {
        return wishlistRepository.existsByUserIdAndProductId(userId, productId);
    }

    @Transactional
    public Wishlist add(Long userId, Long productId) {
        if (wishlistRepository.existsByUserIdAndProductId(userId, productId)) {
            throw new BusinessException(ResultCode.CONFLICT, "Already in wishlist");
        }
        return wishlistRepository.save(
                Wishlist.builder().userId(userId).productId(productId).build()
        );
    }

    @Transactional
    public void remove(Long userId, Long productId) {
        Wishlist w = wishlistRepository.findByUserIdAndProductId(userId, productId)
                .orElseThrow(() -> new BusinessException(ResultCode.NOT_FOUND));
        wishlistRepository.delete(w);
    }
}
