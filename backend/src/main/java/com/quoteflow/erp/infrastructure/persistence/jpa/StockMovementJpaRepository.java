package com.quoteflow.erp.infrastructure.persistence.jpa;

import com.quoteflow.erp.domain.model.StockMovement;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface StockMovementJpaRepository extends JpaRepository<StockMovement, Long> {
    @EntityGraph(attributePaths = {"product", "warehouse", "targetWarehouse"})
    List<StockMovement> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"product", "warehouse", "targetWarehouse"})
    List<StockMovement> findByWarehouseIdOrderByCreatedAtDesc(Long warehouseId);

    @EntityGraph(attributePaths = {"product", "warehouse", "targetWarehouse"})
    List<StockMovement> findByProductIdOrderByCreatedAtDesc(Long productId);
}
