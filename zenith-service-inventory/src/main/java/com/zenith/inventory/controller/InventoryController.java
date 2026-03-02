package com.zenith.inventory.controller;

import com.zenith.common.result.Result;
import com.zenith.inventory.dto.StockRequest;
import com.zenith.inventory.entity.Inventory;
import com.zenith.inventory.service.InventoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/inventory")
@RequiredArgsConstructor
public class InventoryController {

    private final InventoryService inventoryService;

    @PostMapping("/init")
    public Result<Inventory> initStock(@Valid @RequestBody StockRequest request) {
        return Result.success(inventoryService.initStock(request));
    }

    @GetMapping("/{productId}")
    public Result<Inventory> getStock(@PathVariable Long productId) {
        return Result.success(inventoryService.getByProductId(productId));
    }

    @PostMapping("/reserve")
    public Result<Void> reserve(@Valid @RequestBody StockRequest request) {
        inventoryService.reserve(request.getProductId(), request.getQuantity());
        return Result.success();
    }

    @PostMapping("/confirm")
    public Result<Void> confirm(@Valid @RequestBody StockRequest request) {
        inventoryService.confirm(request.getProductId(), request.getQuantity());
        return Result.success();
    }

    @PostMapping("/release")
    public Result<Void> release(@Valid @RequestBody StockRequest request) {
        inventoryService.release(request.getProductId(), request.getQuantity());
        return Result.success();
    }

    @PostMapping("/restock")
    public Result<Inventory> restock(@Valid @RequestBody StockRequest request) {
        return Result.success(inventoryService.restock(request.getProductId(), request.getQuantity()));
    }

    @PostMapping("/adjust")
    public Result<Inventory> adjustStock(@Valid @RequestBody StockRequest request) {
        return Result.success(inventoryService.adjustStock(request.getProductId(), request.getQuantity()));
    }
}