package com.quoteflow.erp.application.dto;

import java.math.BigDecimal;
import java.util.List;

public record DashboardSummaryDto(
    BigDecimal inventoryValueAtCost,
    BigDecimal inventoryValueAtSale,
    int totalSkus,
    int totalUnitsInStock,
    int criticalStockCount,
    int lowStockCount,
    int monthlyQuotesCount,
    BigDecimal monthlyQuotesTotal,
    BigDecimal averageMarginPercent,
    List<RestockAlertDto> restockAlerts,
    List<MovementSeriesPointDto> movementSeries,
    List<WarehouseValuationDto> warehouseValuations
) {
    public record RestockAlertDto(
        Long productId,
        String sku,
        String productName,
        String category,
        int currentStock,
        int minStock,
        int deficit,
        String status
    ) {}

    public record MovementSeriesPointDto(
        String period,
        int entries,
        int exits,
        int transfers
    ) {}

    public record WarehouseValuationDto(
        Long warehouseId,
        String warehouseCode,
        String warehouseName,
        int totalUnits,
        BigDecimal valueAtCost
    ) {}
}
