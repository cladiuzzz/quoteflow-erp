package com.quoteflow.erp.infrastructure.persistence.adapter;

import com.quoteflow.erp.domain.model.InventoryBalance;
import com.quoteflow.erp.domain.repository.InventoryBalanceRepository;
import com.quoteflow.erp.infrastructure.persistence.jpa.InventoryBalanceJpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public class InventoryBalanceRepositoryAdapter implements InventoryBalanceRepository {

    private final InventoryBalanceJpaRepository jpaRepository;

    public InventoryBalanceRepositoryAdapter(InventoryBalanceJpaRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public List<InventoryBalance> findAll() {
        return jpaRepository.findAll();
    }

    @Override
    public List<InventoryBalance> findByWarehouseId(Long warehouseId) {
        return jpaRepository.findByWarehouseId(warehouseId);
    }

    @Override
    public List<InventoryBalance> findByProductId(Long productId) {
        return jpaRepository.findByProductId(productId);
    }

    @Override
    public Optional<InventoryBalance> findByWarehouseIdAndProductId(Long warehouseId, Long productId) {
        return jpaRepository.findByWarehouseIdAndProductId(warehouseId, productId);
    }

    @Override
    public InventoryBalance save(InventoryBalance balance) {
        return jpaRepository.save(balance);
    }
}
