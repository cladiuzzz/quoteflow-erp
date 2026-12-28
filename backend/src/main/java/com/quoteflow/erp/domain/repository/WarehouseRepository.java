package com.quoteflow.erp.domain.repository;

import com.quoteflow.erp.domain.model.Warehouse;
import java.util.List;
import java.util.Optional;

public interface WarehouseRepository {
    List<Warehouse> findAllActive();
    Optional<Warehouse> findById(Long id);
    Optional<Warehouse> findByCode(String code);
    Warehouse save(Warehouse warehouse);
}
