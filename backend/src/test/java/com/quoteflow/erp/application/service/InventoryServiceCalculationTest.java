package com.quoteflow.erp.application.service;

import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import static org.assertj.core.api.Assertions.assertThat;

class InventoryServiceCalculationTest {

    @Test
    void computesMarginPercentAccurately() {
        BigDecimal margin = InventoryService.computeMarginPercent(
            new BigDecimal("1850.00"),
            new BigDecimal("2690.00")
        );
        assertThat(margin).isEqualByComparingTo("31.23");
    }

    @Test
    void classifiesStockStatusesProperly() {
        assertThat(InventoryService.computeStockStatus(0, 10, false)).isEqualTo("OUT_OF_STOCK");
        assertThat(InventoryService.computeStockStatus(6, 10, false)).isEqualTo("CRITICAL");
        assertThat(InventoryService.computeStockStatus(12, 10, false)).isEqualTo("LOW");
        assertThat(InventoryService.computeStockStatus(20, 10, false)).isEqualTo("OPTIMAL");
    }
}
