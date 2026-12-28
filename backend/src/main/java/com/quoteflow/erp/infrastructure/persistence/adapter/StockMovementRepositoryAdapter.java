package com.quoteflow.erp.infrastructure.persistence.adapter;

import com.quoteflow.erp.domain.model.StockMovement;
import com.quoteflow.erp.domain.repository.StockMovementRepository;
import com.quoteflow.erp.infrastructure.persistence.jpa.StockMovementJpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public class StockMovementRepositoryAdapter implements StockMovementRepository {

    private final StockMovementJpaRepository jpaRepository;

    public StockMovementRepositoryAdapter(StockMovementJpaRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public List<StockMovement> findAllOrderByCreatedAtDesc() {
        return jpaRepository.findAllByOrderByCreatedAtDesc();
    }

    @Override
    public List<StockMovement> findByWarehouseIdOrderByCreatedAtDesc(Long warehouseId) {
        return jpaRepository.findByWarehouseIdOrderByCreatedAtDesc(warehouseId);
    }

    @Override
    public List<StockMovement> findByProductIdOrderByCreatedAtDesc(Long productId) {
        return jpaRepository.findByProductIdOrderByCreatedAtDesc(productId);
    }

    @Override
    public StockMovement save(StockMovement movement) {
        return jpaRepository.save(movement);
    }
}
