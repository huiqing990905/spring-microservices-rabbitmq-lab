package com.zenith.order.config;

import com.zenith.common.constant.AppConstants;
import org.springframework.amqp.core.*;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitConfig {

    // ─── 订单超时自动取消 (Dead Letter Queue) ────────────────
    //
    //  [order.delay.queue]  TTL=60s, 没有consumer
    //       ↓ 消息过期
    //  [order.dlx.exchange] Dead Letter Exchange
    //       ↓ routing_key="order.timeout"
    //  [order.cancel.queue] → OrderTimeoutListener 处理取消
    //

    @Bean
    public TopicExchange orderDlxExchange() {
        return new TopicExchange(AppConstants.ORDER_DLX_EXCHANGE);
    }

    @Bean
    public Queue orderDelayQueue() {
        return QueueBuilder.durable(AppConstants.ORDER_DELAY_QUEUE)
                .ttl(AppConstants.ORDER_TIMEOUT_MS)
                .deadLetterExchange(AppConstants.ORDER_DLX_EXCHANGE)
                .deadLetterRoutingKey(AppConstants.ORDER_TIMEOUT_ROUTING_KEY)
                .build();
    }

    @Bean
    public Queue orderCancelQueue() {
        return QueueBuilder.durable(AppConstants.ORDER_CANCEL_QUEUE).build();
    }

    @Bean
    public Binding orderCancelBinding() {
        return BindingBuilder.bind(orderCancelQueue())
                .to(orderDlxExchange())
                .with(AppConstants.ORDER_TIMEOUT_ROUTING_KEY);
    }

    // ─── 监听 Payment 结果 ──────────────────────────────────

    @Bean
    public TopicExchange paymentExchange() {
        return new TopicExchange(AppConstants.PAYMENT_EXCHANGE);
    }

    // 支付成功 queue
    @Bean
    public Queue paymentSuccessQueue() {
        return new Queue(AppConstants.PAYMENT_SUCCESS_QUEUE);
    }

    @Bean
    public Binding paymentSuccessBinding(Queue paymentSuccessQueue, TopicExchange paymentExchange) {
        return BindingBuilder.bind(paymentSuccessQueue)
                .to(paymentExchange)
                .with(AppConstants.PAYMENT_SUCCESS_ROUTING_KEY);
    }

    // 支付失败 queue (补偿用)
    @Bean
    public Queue paymentFailedQueue() {
        return new Queue(AppConstants.PAYMENT_FAILED_QUEUE);
    }

    @Bean
    public Binding paymentFailedBinding(Queue paymentFailedQueue, TopicExchange paymentExchange) {
        return BindingBuilder.bind(paymentFailedQueue)
                .to(paymentExchange)
                .with(AppConstants.PAYMENT_FAILED_ROUTING_KEY);
    }
}