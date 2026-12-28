package com.quoteflow.erp.domain.repository;

import com.quoteflow.erp.domain.model.StockMovement;
import java.util.List;

public interface StockMovementRepository {
    List<StockMovement> findAllOrderByCreatedAtDesc();
    List<StockMovement> findByWarehouseIdOrderByCreatedAtDesc(Long warehouseId);
    List<StockMovement> findByProductIdOrderByCreatedAtDesc(Long productId);
    StockMovement save(StockMovement movement);
}
