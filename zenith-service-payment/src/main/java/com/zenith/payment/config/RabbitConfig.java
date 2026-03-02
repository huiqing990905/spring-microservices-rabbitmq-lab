package com.zenith.payment.config;

import com.zenith.common.constant.AppConstants;
import org.springframework.amqp.core.*;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitConfig {

    @Bean
    public TopicExchange paymentExchange() {
        return new TopicExchange(AppConstants.PAYMENT_EXCHANGE);
    }

    @Bean
    public Queue paymentSuccessQueue() {
        return QueueBuilder.durable(AppConstants.PAYMENT_SUCCESS_QUEUE).build();
    }

    @Bean
    public Binding paymentSuccessBinding() {
        return BindingBuilder
                .bind(paymentSuccessQueue())
                .to(paymentExchange())
                .with(AppConstants.PAYMENT_SUCCESS_ROUTING_KEY);
    }

    // ─── 支付失败 queue (通知 Order 做补偿) ─────────────────
    @Bean
    public Queue paymentFailedQueue() {
        return QueueBuilder.durable(AppConstants.PAYMENT_FAILED_QUEUE).build();
    }

    @Bean
    public Binding paymentFailedBinding() {
        return BindingBuilder
                .bind(paymentFailedQueue())
                .to(paymentExchange())
                .with(AppConstants.PAYMENT_FAILED_ROUTING_KEY);
    }
}