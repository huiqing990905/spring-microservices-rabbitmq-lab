package com.zenith.notification.config;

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
        return QueueBuilder.durable(AppConstants.NOTIFICATION_PAYMENT_SUCCESS_QUEUE).build();
    }

    @Bean
    public Binding paymentSuccessBinding() {
        return BindingBuilder
                .bind(paymentSuccessQueue())
                .to(paymentExchange())
                .with(AppConstants.PAYMENT_SUCCESS_ROUTING_KEY);
    }
}