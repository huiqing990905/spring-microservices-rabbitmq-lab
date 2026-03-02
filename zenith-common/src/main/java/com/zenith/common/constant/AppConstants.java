package com.zenith.common.constant;

public final class AppConstants {

    private AppConstants() {}

    // ─── HTTP Headers ────────────────────────────────────────
    public static final String HEADER_USER_ID = "X-User-Id";
    public static final String HEADER_USER_NAME = "X-User-Name";
    public static final String TOKEN_PREFIX = "Bearer ";
    public static final String AUTH_HEADER = "Authorization";

    // ─── RabbitMQ: Order Timeout (Dead Letter Queue) ─────────
    public static final String ORDER_DELAY_QUEUE = "order.delay.queue";
    public static final String ORDER_CANCEL_QUEUE = "order.cancel.queue";
    public static final String ORDER_DLX_EXCHANGE = "order.dlx.exchange";
    public static final String ORDER_TIMEOUT_ROUTING_KEY = "order.timeout";
    public static final int ORDER_TIMEOUT_MS = 60_000; // 1分钟 (生产环境改 30*60*1000)

    // ─── RabbitMQ: Payment Events ────────────────────────────
    public static final String PAYMENT_EXCHANGE = "payment.exchange";
    public static final String PAYMENT_SUCCESS_ROUTING_KEY = "payment.success";
    public static final String PAYMENT_SUCCESS_QUEUE = "order.payment.success";
    public static final String PAYMENT_FAILED_ROUTING_KEY = "payment.failed";
    public static final String PAYMENT_FAILED_QUEUE = "order.payment.failed";
    public static final String NOTIFICATION_PAYMENT_SUCCESS_QUEUE = "notification.payment.success";

}
