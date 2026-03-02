package com.zenith.cart.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.zenith.cart.dto.CartItem;
import com.zenith.cart.dto.CartItemRequest;
import com.zenith.common.exception.BusinessException;
import com.zenith.common.result.ResultCode;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class CartService {

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;

    /** Redis key: cart:{userId} */
    private String cartKey(String userId) {
        return "cart:" + userId;
    }

    /** 添加商品到购物车 */
    public void addItem(String userId, CartItemRequest request) {
        CartItem item = CartItem.builder()
                .productId(request.getProductId())
                .productName(request.getProductName())
                .price(request.getPrice())
                .quantity(request.getQuantity())
                .build();
        redisTemplate.opsForHash().put(
                cartKey(userId),
                String.valueOf(request.getProductId()),
                toJson(item)
        );
    }

    /** 获取购物车所有商品 */
    public List<CartItem> getCart(String userId) {
        Map<Object, Object> entries = redisTemplate.opsForHash().entries(cartKey(userId));
        List<CartItem> items = new ArrayList<>();
        for (Object value : entries.values()) {
            items.add(fromJson((String) value));
        }
        return items;
    }

    /** 删除购物车中某个商品 */
    public void removeItem(String userId, Long productId) {
        redisTemplate.opsForHash().delete(cartKey(userId), String.valueOf(productId));
    }

    /** 清空购物车 */
    public void clearCart(String userId) {
        redisTemplate.delete(cartKey(userId));
    }

    private String toJson(CartItem item) {
        try {
            return objectMapper.writeValueAsString(item);
        } catch (JsonProcessingException e) {
            throw new BusinessException(ResultCode.INTERNAL_ERROR, "Failed to serialize cart item");
        }
    }

    private CartItem fromJson(String json) {
        try {
            return objectMapper.readValue(json, CartItem.class);
        } catch (JsonProcessingException e) {
            throw new BusinessException(ResultCode.INTERNAL_ERROR, "Failed to deserialize cart item");
        }
    }
}