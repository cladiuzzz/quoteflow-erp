package com.quoteflow.erp.api.controller;

import com.quoteflow.erp.application.dto.*;
import com.quoteflow.erp.application.service.InventoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/inventory")
@Tag(name = "Inventario & Kardex", description = "Catálogo de productos multi-almacén y movimientos de Kardex (Entradas, Salidas y Transferencias)")
public class InventoryController {

    private final InventoryService inventoryService;

    public InventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @GetMapping("/products")
    @Operation(summary = "Consultar catálogo y stock multi-almacén", description = "Filtra productos por almacén, categoría o búsqueda por SKU/nombre.")
    public List<ProductInventoryDto> listProducts(
        @Parameter(description = "ID del almacén para acotar el stock") @RequestParam(required = false) Long warehouseId,
        @Parameter(description = "Nombre exacto de categoría") @RequestParam(required = false) String category,
        @Parameter(description = "Texto de búsqueda por SKU, nombre o categoría") @RequestParam(required = false) String search
    ) {
        return inventoryService.listProducts(warehouseId, category, search);
    }

    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Crear nuevo producto en el catálogo")
    public ProductInventoryDto createProduct(@Valid @RequestBody CreateProductRequest request) {
        return inventoryService.createProduct(request);
    }

    @GetMapping("/movements")
    @Operation(summary = "Consultar historial de Kardex", description = "Lista movimientos de entradas, salidas y transferencias ordenados cronológicamente.")
    public List<StockMovementDto> listMovements(
        @RequestParam(required = false) Long warehouseId,
        @RequestParam(required = false) Long productId
    ) {
        return inventoryService.listMovements(warehouseId, productId);
    }

    @PostMapping("/movements")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Registrar movimiento de Kardex", description = "Registra una entrada (IN), salida (OUT), transferencia entre almacenes (TRANSFER) o ajuste (ADJUSTMENT).")
    public StockMovementDto registerMovement(@Valid @RequestBody CreateStockMovementRequest request) {
        return inventoryService.registerMovement(request);
    }
}
