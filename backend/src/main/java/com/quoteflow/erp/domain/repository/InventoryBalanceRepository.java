package com.quoteflow.erp.domain.repository;

import com.quoteflow.erp.domain.model.InventoryBalance;
import java.util.List;
import java.util.Optional;

public interface InventoryBalanceRepository {
    List<InventoryBalance> findAll();
    List<InventoryBalance> findByWarehouseId(Long warehouseId);
    List<InventoryBalance> findByProductId(Long productId);
    Optional<InventoryBalance> findByWarehouseIdAndProductId(Long warehouseId, Long productId);
    InventoryBalance save(InventoryBalance balance);
}
