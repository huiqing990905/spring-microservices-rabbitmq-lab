package com.zenith.payment.service;

import com.zenith.common.constant.AppConstants;
import com.zenith.common.exception.BusinessException;
import com.zenith.common.result.ResultCode;
import com.zenith.payment.dto.PaymentRequest;
import com.zenith.payment.entity.Payment;
import com.zenith.payment.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final RabbitTemplate rabbitTemplate;

    /** 处理支付 */
    @Transactional
    public Payment processPayment(PaymentRequest request) {
        // 幂等检查：同一订单只能支付一次
        if (paymentRepository.existsByOrderId(request.getOrderId())) {
            return paymentRepository.findByOrderId(request.getOrderId()).get();
        }

        // 创建支付记录
        Payment payment = Payment.builder()
                .orderId(request.getOrderId())
                .userId(request.getUserId())
                .amount(request.getAmount())
                .transactionId(UUID.randomUUID().toString())
                .status("SUCCESS")
                .build();

        paymentRepository.save(payment);

        // 发送支付成功事件 (notification 服务会消费)
        rabbitTemplate.convertAndSend(
                AppConstants.PAYMENT_EXCHANGE,
                AppConstants.PAYMENT_SUCCESS_ROUTING_KEY,
                Map.of(
                        "orderId", request.getOrderId(),
                        "userId", request.getUserId(),
                        "amount", request.getAmount().toString(),
                        "transactionId", payment.getTransactionId()
                )
        );

        log.info("Payment processed for order {}, transactionId: {}",
                request.getOrderId(), payment.getTransactionId());

        return payment;
    }

    /** 查询支付记录 */
    public Payment getByOrderId(Long orderId) {
        return paymentRepository.findByOrderId(orderId)
                .orElseThrow(() -> new BusinessException(ResultCode.PAYMENT_NOT_FOUND));
    }
}