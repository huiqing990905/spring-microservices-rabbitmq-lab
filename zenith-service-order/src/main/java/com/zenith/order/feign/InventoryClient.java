package com.zenith.order.feign;

import com.zenith.common.result.Result;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.Map;

@FeignClient(name = "zenith-service-inventory", fallback = InventoryClientFallback.class)
public interface InventoryClient {

    @PostMapping("/api/inventory/reserve")
    Result<Void> reserve(@RequestBody Map<String, Object> request);

    @PostMapping("/api/inventory/confirm")
    Result<Void> confirm(@RequestBody Map<String, Object> request);

    @PostMapping("/api/inventory/release")
    Result<Void> release(@RequestBody Map<String, Object> request);
}