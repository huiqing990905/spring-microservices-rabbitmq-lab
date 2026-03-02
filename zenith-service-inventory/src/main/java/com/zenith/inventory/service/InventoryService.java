package com.zenith.inventory.service;

import com.zenith.common.exception.BusinessException;
import com.zenith.common.result.ResultCode;
import com.zenith.inventory.dto.StockRequest;
import com.zenith.inventory.entity.Inventory;
import com.zenith.inventory.repository.InventoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class InventoryService {

    private final InventoryRepository inventoryRepository;

    /** 初始化商品库存 */
    @Transactional
    public Inventory initStock(StockRequest request) {
        Inventory inventory = Inventory.builder()
                .productId(request.getProductId())
                .stock(request.getQuantity())
                .build();
        return inventoryRepository.save(inventory);
    }

    /** 查询库存 */
    public Inventory getByProductId(Long productId) {
        return inventoryRepository.findByProductId(productId)
                .orElseThrow(() -> new BusinessException(ResultCode.INVENTORY_NOT_FOUND));
    }

    /** 预留库存（下单时调用） */
    @Transactional
    public void reserve(Long productId, Integer quantity) {
        Inventory inventory = getByProductId(productId);
        if (inventory.getAvailableStock() < quantity) {
            throw new BusinessException(ResultCode.INSUFFICIENT_STOCK);
        }
        inventory.setReserved(inventory.getReserved() + quantity);
        inventoryRepository.save(inventory);
    }

    /** 确认扣减（支付成功后调用） */
    @Transactional
    public void confirm(Long productId, Integer quantity) {
        Inventory inventory = getByProductId(productId);
        inventory.setStock(inventory.getStock() - quantity);
        inventory.setReserved(inventory.getReserved() - quantity);
        inventoryRepository.save(inventory);
    }

    /** 释放预留（订单取消/超时调用） */
    @Transactional
    public void release(Long productId, Integer quantity) {
        Inventory inventory = getByProductId(productId);
        inventory.setReserved(inventory.getReserved() - quantity);
        inventoryRepository.save(inventory);
    }

    /** 补货（增加库存） */
    @Transactional
    public Inventory restock(Long productId, Integer quantity) {
        Inventory inventory = getByProductId(productId);
        inventory.setStock(inventory.getStock() + quantity);
        return inventoryRepository.save(inventory);
    }

    /** 调整库存（直接设定总量） */
    @Transactional
    public Inventory adjustStock(Long productId, Integer quantity) {
        Inventory inventory = getByProductId(productId);
        inventory.setStock(quantity);
        inventory.setReserved(0);
        return inventoryRepository.save(inventory);
    }
}