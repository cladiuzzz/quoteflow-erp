package com.quoteflow.erp.application.service;

import com.quoteflow.erp.application.dto.DashboardSummaryDto;
import com.quoteflow.erp.application.dto.ProductInventoryDto;
import com.quoteflow.erp.domain.model.*;
import com.quoteflow.erp.domain.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@Transactional(readOnly = true)
public class DashboardService {

    private final InventoryService inventoryService;
    private final WarehouseRepository warehouseRepository;
    private final InventoryBalanceRepository balanceRepository;
    private final StockMovementRepository movementRepository;
    private final QuoteRepository quoteRepository;

    public DashboardService(
        InventoryService inventoryService,
        WarehouseRepository warehouseRepository,
        InventoryBalanceRepository balanceRepository,
        StockMovementRepository movementRepository,
        QuoteRepository quoteRepository
    ) {
        this.inventoryService = inventoryService;
        this.warehouseRepository = warehouseRepository;
        this.balanceRepository = balanceRepository;
        this.movementRepository = movementRepository;
        this.quoteRepository = quoteRepository;
    }

    public DashboardSummaryDto getSummary() {
        List<ProductInventoryDto> products = inventoryService.listProducts(null, null, null);
        List<Warehouse> warehouses = warehouseRepository.findAllActive();
        List<InventoryBalance> balances = balanceRepository.findAll();
        List<StockMovement> movements = movementRepository.findAllOrderByCreatedAtDesc();
        List<Quote> quotes = quoteRepository.findAllOrderByCreatedAtDesc();

        BigDecimal valueAtCost = BigDecimal.ZERO;
        BigDecimal valueAtSale = BigDecimal.ZERO;
        int totalUnits = 0;
        int criticalCount = 0;
        int lowCount = 0;

        List<DashboardSummaryDto.RestockAlertDto> alerts = new ArrayList<>();

        for (ProductInventoryDto p : products) {
            BigDecimal qty = BigDecimal.valueOf(p.totalStock());
            valueAtCost = valueAtCost.add(p.costPrice().multiply(qty));
            valueAtSale = valueAtSale.add(p.salePrice().multiply(qty));
            totalUnits += p.totalStock();

            if ("CRITICAL".equals(p.stockStatus()) || "OUT_OF_STOCK".equals(p.stockStatus())) {
                criticalCount++;
                alerts.add(new DashboardSummaryDto.RestockAlertDto(
                    p.id(), p.sku(), p.name(), p.category(),
                    p.totalStock(), p.minStock(),
                    Math.max(0, p.minStock() - p.totalStock()),
                    p.stockStatus()
                ));
            } else if ("LOW".equals(p.stockStatus())) {
                lowCount++;
                alerts.add(new DashboardSummaryDto.RestockAlertDto(
                    p.id(), p.sku(), p.name(), p.category(),
                    p.totalStock(), p.minStock(),
                    Math.max(0, (int) Math.ceil(p.minStock() * 1.5) - p.totalStock()),
                    p.stockStatus()
                ));
            }
        }

        alerts.sort(Comparator.comparingInt(DashboardSummaryDto.RestockAlertDto::deficit).reversed());

        OffsetDateTime thirtyDaysAgo = OffsetDateTime.now().minusDays(30);
        List<Quote> monthlyQuotes = quotes.stream()
            .filter(q -> q.getCreatedAt().isAfter(thirtyDaysAgo))
            .toList();

        BigDecimal monthlyQuotesTotal = monthlyQuotes.stream()
            .map(Quote::getTotalAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add)
            .setScale(2, RoundingMode.HALF_UP);

        BigDecimal averageMargin = quotes.isEmpty()
            ? BigDecimal.ZERO
            : quotes.stream()
                .map(Quote::getGrossMarginPercent)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .divide(BigDecimal.valueOf(quotes.size()), 2, RoundingMode.HALF_UP);

        // Last 6 months movement aggregation
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("MMM yy", Locale.forLanguageTag("es-PE"));
        YearMonth currentYm = YearMonth.now();
        Map<YearMonth, int[]> seriesMap = new LinkedHashMap<>();
        for (int i = 5; i >= 0; i--) {
            seriesMap.put(currentYm.minusMonths(i), new int[]{0, 0, 0});
        }

        for (StockMovement m : movements) {
            YearMonth ym = YearMonth.from(m.getCreatedAt());
            int[] bucket = seriesMap.get(ym);
            if (bucket != null) {
                switch (m.getType()) {
                    case IN -> bucket[0] += m.getQuantity();
                    case OUT -> bucket[1] += m.getQuantity();
                    case TRANSFER_IN, TRANSFER_OUT -> bucket[2] += m.getQuantity();
                    case ADJUSTMENT -> bucket[0] += m.getQuantity();
                }
            }
        }

        List<DashboardSummaryDto.MovementSeriesPointDto> movementSeries = seriesMap.entrySet().stream()
            .map(e -> {
                String label = e.getKey().format(fmt);
                String capitalized = label.substring(0, 1).toUpperCase(Locale.ROOT) + label.substring(1);
                return new DashboardSummaryDto.MovementSeriesPointDto(
                    capitalized, e.getValue()[0], e.getValue()[1], e.getValue()[2]
                );
            })
            .toList();

        // Warehouse valuations
        Map<Long, BigDecimal> whCostMap = new HashMap<>();
        Map<Long, Integer> whUnitsMap = new HashMap<>();
        for (InventoryBalance b : balances) {
            Long whId = b.getWarehouse().getId();
            whUnitsMap.merge(whId, b.getQuantity(), Integer::sum);
            BigDecimal cost = b.getProduct().getCostPrice().multiply(BigDecimal.valueOf(b.getQuantity()));
            whCostMap.merge(whId, cost, BigDecimal::add);
        }

        List<DashboardSummaryDto.WarehouseValuationDto> warehouseValuations = warehouses.stream()
            .map(w -> new DashboardSummaryDto.WarehouseValuationDto(
                w.getId(),
                w.getCode(),
                w.getName(),
                whUnitsMap.getOrDefault(w.getId(), 0),
                whCostMap.getOrDefault(w.getId(), BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP)
            ))
            .toList();

        return new DashboardSummaryDto(
            valueAtCost.setScale(2, RoundingMode.HALF_UP),
            valueAtSale.setScale(2, RoundingMode.HALF_UP),
            products.size(),
            totalUnits,
            criticalCount,
            lowCount,
            monthlyQuotes.size(),
            monthlyQuotesTotal,
            averageMargin,
            alerts,
            movementSeries,
            warehouseValuations
        );
    }
}
