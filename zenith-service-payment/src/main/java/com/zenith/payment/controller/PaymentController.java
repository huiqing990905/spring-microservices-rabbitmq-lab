package com.zenith.payment.controller;

import com.zenith.common.result.Result;
import com.zenith.payment.dto.PaymentRequest;
import com.zenith.payment.entity.Payment;
import com.zenith.payment.service.PaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping
    public Result<Payment> pay(@Valid @RequestBody PaymentRequest request) {
        return Result.success(paymentService.processPayment(request));
    }

    @GetMapping("/order/{orderId}")
    public Result<Payment> getByOrderId(@PathVariable Long orderId) {
        return Result.success(paymentService.getByOrderId(orderId));
    }
}