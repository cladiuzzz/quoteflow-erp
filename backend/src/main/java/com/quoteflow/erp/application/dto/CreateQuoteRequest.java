package com.quoteflow.erp.application.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record CreateQuoteRequest(
    @NotBlank @Size(max = 160) String customerName,
    @NotBlank @Size(min = 8, max = 20) String customerRuc,
    @Email @Size(max = 160) String customerEmail,
    @NotNull Long warehouseId,
    @DecimalMin("0.00") @DecimalMax("60.00") BigDecimal discountPercent,
    LocalDate validUntil,
    @Size(max = 500) String notes,
    @NotEmpty @Valid List<CreateQuoteItemRequest> items
) {
    public record CreateQuoteItemRequest(
        @NotNull Long productId,
        @NotNull @Min(1) Integer quantity,
        @DecimalMin("0.00") BigDecimal unitPrice,
        @DecimalMin("0.00") @DecimalMax("60.00") BigDecimal discountPercent
    ) {}
}
