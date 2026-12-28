package com.quoteflow.erp.application.dto;

import com.quoteflow.erp.domain.model.QuoteStatus;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

public record QuoteDto(
    Long id,
    String quoteCode,
    String customerName,
    String customerRuc,
    String customerEmail,
    Long warehouseId,
    String warehouseName,
    String currency,
    BigDecimal subtotal,
    BigDecimal discountPercent,
    BigDecimal discountAmount,
    BigDecimal igvRate,
    BigDecimal igvAmount,
    BigDecimal totalAmount,
    BigDecimal totalCost,
    BigDecimal grossMarginAmount,
    BigDecimal grossMarginPercent,
    QuoteStatus status,
    LocalDate validUntil,
    String notes,
    List<QuoteItemDto> items,
    OffsetDateTime createdAt
) {
    public record QuoteItemDto(
        Long id,
        Long productId,
        String productSku,
        String productName,
        Integer quantity,
        BigDecimal unitCost,
        BigDecimal unitPrice,
        BigDecimal discountPercent,
        BigDecimal lineSubtotal,
        BigDecimal lineCost,
        BigDecimal lineMargin
    ) {}
}
