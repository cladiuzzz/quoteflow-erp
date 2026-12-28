package com.quoteflow.erp.application.dto;

import java.math.BigDecimal;
import java.util.List;

public record ProductInventoryDto(
    Long id,
    String sku,
    String name,
    String description,
    String category,
    String unit,
    BigDecimal costPrice,
    BigDecimal salePrice,
    BigDecimal marginPercent,
    Integer minStock,
    Integer totalStock,
    String stockStatus,
    List<WarehouseStockDto> warehouseStocks
) {
    public record WarehouseStockDto(
        Long warehouseId,
        String warehouseCode,
        String warehouseName,
        Integer quantity
    ) {}
}
