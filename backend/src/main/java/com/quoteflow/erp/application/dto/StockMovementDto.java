package com.quoteflow.erp.application.dto;

import com.quoteflow.erp.domain.model.MovementType;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record StockMovementDto(
    Long id,
    String referenceCode,
    Long productId,
    String productSku,
    String productName,
    Long warehouseId,
    String warehouseName,
    Long targetWarehouseId,
    String targetWarehouseName,
    MovementType type,
    Integer quantity,
    BigDecimal unitCost,
    Integer previousStock,
    Integer resultingStock,
    String reason,
    String performedBy,
    OffsetDateTime createdAt
) {}
