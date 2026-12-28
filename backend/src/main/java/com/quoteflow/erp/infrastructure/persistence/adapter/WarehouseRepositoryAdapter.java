package com.quoteflow.erp.infrastructure.persistence.adapter;

import com.quoteflow.erp.domain.model.Warehouse;
import com.quoteflow.erp.domain.repository.WarehouseRepository;
import com.quoteflow.erp.infrastructure.persistence.jpa.WarehouseJpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public class WarehouseRepositoryAdapter implements WarehouseRepository {

    private final WarehouseJpaRepository jpaRepository;

    public WarehouseRepositoryAdapter(WarehouseJpaRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public List<Warehouse> findAllActive() {
        return jpaRepository.findByActiveTrueOrderByIdAsc();
    }

    @Override
    public Optional<Warehouse> findById(Long id) {
        return jpaRepository.findById(id);
    }

    @Override
    public Optional<Warehouse> findByCode(String code) {
        return jpaRepository.findByCode(code);
    }

    @Override
    public Warehouse save(Warehouse warehouse) {
        return jpaRepository.save(warehouse);
    }
}
