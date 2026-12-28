package com.quoteflow.erp.infrastructure.persistence.jpa;

import com.quoteflow.erp.domain.model.InventoryBalance;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface InventoryBalanceJpaRepository extends JpaRepository<InventoryBalance, Long> {
    @Override
    @EntityGraph(attributePaths = {"warehouse", "product"})
    List<InventoryBalance> findAll();

    @EntityGraph(attributePaths = {"warehouse", "product"})
    List<InventoryBalance> findByWarehouseId(Long warehouseId);

    @EntityGraph(attributePaths = {"warehouse", "product"})
    List<InventoryBalance> findByProductId(Long productId);

    @EntityGraph(attributePaths = {"warehouse", "product"})
    Optional<InventoryBalance> findByWarehouseIdAndProductId(Long warehouseId, Long productId);
}
