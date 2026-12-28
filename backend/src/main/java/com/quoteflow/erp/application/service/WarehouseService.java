package com.quoteflow.erp.application.service;

import com.quoteflow.erp.application.dto.WarehouseDto;
import com.quoteflow.erp.domain.exception.ResourceNotFoundException;
import com.quoteflow.erp.domain.model.Warehouse;
import com.quoteflow.erp.domain.repository.WarehouseRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class WarehouseService {

    private final WarehouseRepository warehouseRepository;

    public WarehouseService(WarehouseRepository warehouseRepository) {
        this.warehouseRepository = warehouseRepository;
    }

    public List<WarehouseDto> listAll() {
        return warehouseRepository.findAllActive().stream()
            .map(this::toDto)
            .toList();
    }

    public WarehouseDto getById(Long id) {
        Warehouse warehouse = warehouseRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Almacén no encontrado con ID: " + id));
        return toDto(warehouse);
    }

    private WarehouseDto toDto(Warehouse w) {
        return new WarehouseDto(
            w.getId(),
            w.getCode(),
            w.getName(),
            w.getCity(),
            w.getAddress(),
            w.getManagerName(),
            w.isActive()
        );
    }
}
