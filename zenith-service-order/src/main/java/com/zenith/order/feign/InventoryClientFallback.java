package com.zenith.order.feign;

import com.zenith.common.result.Result;
import com.zenith.common.result.ResultCode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.Map;

@Component
@Slf4j
public class InventoryClientFallback implements InventoryClient {

    @Override
    public Result<Void> reserve(Map<String, Object> request) {
        log.warn(">>> [CIRCUIT BREAKER] 库存服务不可用，reserve 降级: {}", request);
        return Result.fail(ResultCode.SERVICE_UNAVAILABLE);
    }

    @Override
    public Result<Void> confirm(Map<String, Object> request) {
        log.warn(">>> [CIRCUIT BREAKER] 库存服务不可用，confirm 降级: {}", request);
        return Result.fail(ResultCode.SERVICE_UNAVAILABLE);
    }

    @Override
    public Result<Void> release(Map<String, Object> request) {
        log.warn(">>> [CIRCUIT BREAKER] 库存服务不可用，release 降级: {}", request);
        return Result.fail(ResultCode.SERVICE_UNAVAILABLE);
    }
}