package com.quoteflow.erp.application.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record CreateStockMovementRequest(
    @NotNull Long productId,
    @NotNull Long warehouseId,
    Long targetWarehouseId,
    @NotBlank String movementType,
    @NotNull @Min(1) Integer quantity,
    @DecimalMin("0.00") BigDecimal unitCost,
    @Size(max = 40) String referenceCode,
    @NotBlank @Size(max = 255) String reason,
    @Size(max = 100) String performedBy
) {}
