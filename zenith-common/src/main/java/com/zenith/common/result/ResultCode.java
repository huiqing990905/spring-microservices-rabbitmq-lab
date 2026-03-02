package com.zenith.common.result;

import lombok.Getter;

/**
 * Standard response codes used across all microservices.
 * Each code maps to an HTTP-style status + business message.
 */
@Getter
public enum ResultCode {

    SUCCESS(200, "OK"),
    BAD_REQUEST(400, "Bad request"),
    UNAUTHORIZED(401, "Unauthorized"),
    FORBIDDEN(403, "Forbidden"),
    NOT_FOUND(404, "Resource not found"),
    CONFLICT(409, "Resource conflict"),
    INTERNAL_ERROR(500, "Internal server error"),
    SERVICE_UNAVAILABLE(503, "Service temporarily unavailable"),

    // ─── User (1xxx) ─────────────────────────────────────────
    USER_ALREADY_EXISTS(1001, "User already exists"),
    USER_NOT_FOUND(1002, "User not found"),
    INVALID_CREDENTIALS(1003, "Invalid username or password"),

    // ─── Product (2xxx) ──────────────────────────────────────
    PRODUCT_NOT_FOUND(2001, "Product not found"),
    PRODUCT_ALREADY_EXISTS(2002, "Product already exists"),
    CATEGORY_NOT_FOUND(2003, "Category not found"),

    // ─── Order (3xxx) ────────────────────────────────────────
    ORDER_NOT_FOUND(3001, "Order not found"),
    ORDER_CANNOT_CANCEL(3002, "Order cannot be cancelled in current state"),
    ORDER_ALREADY_PAID(3003, "Order has already been paid"),

    // ─── Payment (4xxx) ──────────────────────────────────────
    PAYMENT_FAILED(4001, "Payment processing failed"),
    PAYMENT_NOT_FOUND(4002, "Payment record not found"),

    // ─── Inventory (5xxx) ────────────────────────────────────
    OUT_OF_STOCK(5001, "Product is out of stock"),
    INSUFFICIENT_STOCK(5002, "Insufficient stock for requested quantity"),
    INVENTORY_NOT_FOUND(5003, "Inventory record not found"),

    // ─── Cart (6xxx) ─────────────────────────────────────────
    CART_EMPTY(6001, "Cart is empty"),
    CART_ITEM_NOT_FOUND(6002, "Cart item not found"),

    // ─── Review (7xxx) ─────────────────────────────────────
    REVIEW_NOT_FOUND(7001, "Review not found"),
    REVIEW_ALREADY_EXISTS(7002, "You already reviewed this product");

    private final int code;
    private final String message;

    ResultCode(int code, String message) {
        this.code = code;
        this.message = message;
    }
}
