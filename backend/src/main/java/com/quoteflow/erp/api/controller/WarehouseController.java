package com.quoteflow.erp.api.controller;

import com.quoteflow.erp.application.dto.WarehouseDto;
import com.quoteflow.erp.application.service.WarehouseService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/warehouses")
@Tag(name = "Almacenes", description = "Gestión y consulta de almacenes y hubs logísticos")
public class WarehouseController {

    private final WarehouseService warehouseService;

    public WarehouseController(WarehouseService warehouseService) {
        this.warehouseService = warehouseService;
    }

    @GetMapping
    @Operation(summary = "Listar almacenes activos", description = "Devuelve todos los almacenes operativos de la organización.")
    public List<WarehouseDto> listAll() {
        return warehouseService.listAll();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtener almacén por ID")
    public WarehouseDto getById(@PathVariable Long id) {
        return warehouseService.getById(id);
    }
}
