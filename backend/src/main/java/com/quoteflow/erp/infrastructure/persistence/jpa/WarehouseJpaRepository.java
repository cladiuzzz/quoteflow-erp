package com.quoteflow.erp.infrastructure.persistence.jpa;

import com.quoteflow.erp.domain.model.Warehouse;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface WarehouseJpaRepository extends JpaRepository<Warehouse, Long> {
    List<Warehouse> findByActiveTrueOrderByIdAsc();
    Optional<Warehouse> findByCode(String code);
}
