package com.zenith.notification.listener;

import com.zenith.common.constant.AppConstants;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import java.util.Map;

@Component
@Slf4j
public class PaymentListener {

    @RabbitListener(queues = AppConstants.NOTIFICATION_PAYMENT_SUCCESS_QUEUE)
    public void handlePaymentSuccess(Map<String, Object> message) {
        log.info("=== 收到支付成功通知 ===");
        log.info("订单ID: {}", message.get("orderId"));
        log.info("用户ID: {}", message.get("userId"));
        log.info("金额: {}", message.get("amount"));
        log.info("交易号: {}", message.get("transactionId"));

        // TODO: 这里发真正的邮件/短信/Push通知
        // emailService.send(...)
        // smsService.send(...)

        log.info("=== 通知处理完成 ===");
    }
}