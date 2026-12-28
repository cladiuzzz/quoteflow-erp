package com.quoteflow.erp.application.service;

import com.quoteflow.erp.application.dto.*;
import com.quoteflow.erp.domain.exception.BusinessValidationException;
import com.quoteflow.erp.domain.exception.InsufficientStockException;
import com.quoteflow.erp.domain.exception.ResourceNotFoundException;
import com.quoteflow.erp.domain.model.*;
import com.quoteflow.erp.domain.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Year;
import java.util.*;

@Service
public class InventoryService {

    private final ProductRepository productRepository;
    private final WarehouseRepository warehouseRepository;
    private final InventoryBalanceRepository balanceRepository;
    private final StockMovementRepository movementRepository;

    public InventoryService(
        ProductRepository productRepository,
        WarehouseRepository warehouseRepository,
        InventoryBalanceRepository balanceRepository,
        StockMovementRepository movementRepository
    ) {
        this.productRepository = productRepository;
        this.warehouseRepository = warehouseRepository;
        this.balanceRepository = balanceRepository;
        this.movementRepository = movementRepository;
    }

    @Transactional(readOnly = true)
    public List<ProductInventoryDto> listProducts(Long warehouseId, String category, String search) {
        List<Product> products = productRepository.findAllActive();
        List<Warehouse> warehouses = warehouseRepository.findAllActive();
        List<InventoryBalance> balances = balanceRepository.findAll();

        Map<Long, Map<Long, Integer>> stockByProductAndWarehouse = new HashMap<>();
        for (InventoryBalance b : balances) {
            stockByProductAndWarehouse
                .computeIfAbsent(b.getProduct().getId(), k -> new HashMap<>())
                .put(b.getWarehouse().getId(), b.getQuantity());
        }

        String normalizedSearch = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        String normalizedCategory = category == null ? "" : category.trim().toLowerCase(Locale.ROOT);

        return products.stream()
            .filter(p -> normalizedCategory.isEmpty() || p.getCategory().toLowerCase(Locale.ROOT).equals(normalizedCategory))
            .filter(p -> normalizedSearch.isEmpty()
                || p.getSku().toLowerCase(Locale.ROOT).contains(normalizedSearch)
                || p.getName().toLowerCase(Locale.ROOT).contains(normalizedSearch)
                || p.getCategory().toLowerCase(Locale.ROOT).contains(normalizedSearch))
            .map(product -> {
                Map<Long, Integer> whMap = stockByProductAndWarehouse.getOrDefault(product.getId(), Map.of());
                List<ProductInventoryDto.WarehouseStockDto> whStocks = warehouses.stream()
                    .map(w -> new ProductInventoryDto.WarehouseStockDto(
                        w.getId(),
                        w.getCode(),
                        w.getName(),
                        whMap.getOrDefault(w.getId(), 0)
                    ))
                    .toList();

                int scopedStock = warehouseId != null
                    ? whMap.getOrDefault(warehouseId, 0)
                    : whStocks.stream().mapToInt(ProductInventoryDto.WarehouseStockDto::quantity).sum();

                String status = computeStockStatus(scopedStock, product.getMinStock(), warehouseId != null);
                BigDecimal marginPct = computeMarginPercent(product.getCostPrice(), product.getSalePrice());

                return new ProductInventoryDto(
                    product.getId(),
                    product.getSku(),
                    product.getName(),
                    product.getDescription(),
                    product.getCategory(),
                    product.getUnit(),
                    product.getCostPrice(),
                    product.getSalePrice(),
                    marginPct,
                    product.getMinStock(),
                    scopedStock,
                    status,
                    whStocks
                );
            })
            .toList();
    }

    @Transactional
    public ProductInventoryDto createProduct(CreateProductRequest request) {
        if (productRepository.findBySku(request.sku().trim().toUpperCase(Locale.ROOT)).isPresent()) {
            throw new BusinessValidationException("Ya existe un producto con el SKU: " + request.sku());
        }

        Product product = new Product();
        product.setSku(request.sku().trim().toUpperCase(Locale.ROOT));
        product.setName(request.name().trim());
        product.setDescription(request.description());
        product.setCategory(request.category().trim());
        product.setUnit(request.unit().trim().toUpperCase(Locale.ROOT));
        product.setCostPrice(request.costPrice().setScale(2, RoundingMode.HALF_UP));
        product.setSalePrice(request.salePrice().setScale(2, RoundingMode.HALF_UP));
        product.setMinStock(request.minStock());
        product.setActive(true);

        Product saved = productRepository.save(product);

        List<Warehouse> warehouses = warehouseRepository.findAllActive();
        for (Warehouse w : warehouses) {
            int qty = (request.initialWarehouseId() != null
                && request.initialWarehouseId().equals(w.getId())
                && request.initialStock() != null)
                ? request.initialStock()
                : 0;
            balanceRepository.save(new InventoryBalance(w, saved, qty));

            if (qty > 0) {
                StockMovement movement = new StockMovement();
                movement.setReferenceCode("INI-" + Year.now().getValue() + "-" + String.format("%04d", saved.getId()));
                movement.setProduct(saved);
                movement.setWarehouse(w);
                movement.setType(MovementType.IN);
                movement.setQuantity(qty);
                movement.setUnitCost(saved.getCostPrice());
                movement.setPreviousStock(0);
                movement.setResultingStock(qty);
                movement.setReason("Carga inicial de inventario");
                movement.setPerformedBy("Administrador");
                movementRepository.save(movement);
            }
        }

        return listProducts(null, null, saved.getSku()).stream()
            .filter(dto -> dto.id().equals(saved.getId()))
            .findFirst()
            .orElseThrow();
    }

    @Transactional(readOnly = true)
    public List<StockMovementDto> listMovements(Long warehouseId, Long productId) {
        List<StockMovement> movements;
        if (productId != null) {
            movements = movementRepository.findByProductIdOrderByCreatedAtDesc(productId);
        } else if (warehouseId != null) {
            movements = movementRepository.findByWarehouseIdOrderByCreatedAtDesc(warehouseId);
        } else {
            movements = movementRepository.findAllOrderByCreatedAtDesc();
        }
        return movements.stream().map(this::toMovementDto).toList();
    }

    @Transactional
    public StockMovementDto registerMovement(CreateStockMovementRequest request) {
        Product product = productRepository.findById(request.productId())
            .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado: " + request.productId()));
        Warehouse warehouse = warehouseRepository.findById(request.warehouseId())
            .orElseThrow(() -> new ResourceNotFoundException("Almacén no encontrado: " + request.warehouseId()));

        String rawType = request.movementType().trim().toUpperCase(Locale.ROOT);
        BigDecimal unitCost = request.unitCost() != null ? request.unitCost() : product.getCostPrice();
        String performedBy = (request.performedBy() == null || request.performedBy().isBlank())
            ? "Operador Almacén"
            : request.performedBy().trim();

        InventoryBalance sourceBalance = balanceRepository
            .findByWarehouseIdAndProductId(warehouse.getId(), product.getId())
            .orElseGet(() -> balanceRepository.save(new InventoryBalance(warehouse, product, 0)));

        int previousStock = sourceBalance.getQuantity();
        String refCode = (request.referenceCode() != null && !request.referenceCode().isBlank())
            ? request.referenceCode().trim().toUpperCase(Locale.ROOT)
            : generateReference(rawType);

        if ("TRANSFER".equals(rawType)) {
            if (request.targetWarehouseId() == null) {
                throw new BusinessValidationException("Debe seleccionar un almacén destino para una transferencia.");
            }
            if (request.targetWarehouseId().equals(warehouse.getId())) {
                throw new BusinessValidationException("El almacén origen y destino no pueden ser el mismo.");
            }
            if (previousStock < request.quantity()) {
                throw new InsufficientStockException(
                    "Stock insuficiente en " + warehouse.getName() + ". Disponible: " + previousStock
                );
            }

            Warehouse targetWarehouse = warehouseRepository.findById(request.targetWarehouseId())
                .orElseThrow(() -> new ResourceNotFoundException("Almacén destino no encontrado: " + request.targetWarehouseId()));

            InventoryBalance targetBalance = balanceRepository
                .findByWarehouseIdAndProductId(targetWarehouse.getId(), product.getId())
                .orElseGet(() -> balanceRepository.save(new InventoryBalance(targetWarehouse, product, 0)));

            int newSourceStock = previousStock - request.quantity();
            sourceBalance.setQuantity(newSourceStock);
            balanceRepository.save(sourceBalance);

            int prevTargetStock = targetBalance.getQuantity();
            int newTargetStock = prevTargetStock + request.quantity();
            targetBalance.setQuantity(newTargetStock);
            balanceRepository.save(targetBalance);

            StockMovement outMove = new StockMovement();
            outMove.setReferenceCode(refCode);
            outMove.setProduct(product);
            outMove.setWarehouse(warehouse);
            outMove.setTargetWarehouse(targetWarehouse);
            outMove.setType(MovementType.TRANSFER_OUT);
            outMove.setQuantity(request.quantity());
            outMove.setUnitCost(unitCost);
            outMove.setPreviousStock(previousStock);
            outMove.setResultingStock(newSourceStock);
            outMove.setReason(request.reason().trim());
            outMove.setPerformedBy(performedBy);
            StockMovement savedOut = movementRepository.save(outMove);

            StockMovement inMove = new StockMovement();
            inMove.setReferenceCode(refCode);
            inMove.setProduct(product);
            inMove.setWarehouse(targetWarehouse);
            inMove.setTargetWarehouse(warehouse);
            inMove.setType(MovementType.TRANSFER_IN);
            inMove.setQuantity(request.quantity());
            inMove.setUnitCost(unitCost);
            inMove.setPreviousStock(prevTargetStock);
            inMove.setResultingStock(newTargetStock);
            inMove.setReason("Recepción desde " + warehouse.getName() + " — " + request.reason().trim());
            inMove.setPerformedBy(performedBy);
            movementRepository.save(inMove);

            return toMovementDto(savedOut);
        }

        MovementType type;
        int resultingStock;
        if ("IN".equals(rawType)) {
            type = MovementType.IN;
            resultingStock = previousStock + request.quantity();
        } else if ("OUT".equals(rawType)) {
            type = MovementType.OUT;
            if (previousStock < request.quantity()) {
                throw new InsufficientStockException(
                    "Stock insuficiente en " + warehouse.getName() + ". Disponible: " + previousStock
                );
            }
            resultingStock = previousStock - request.quantity();
        } else if ("ADJUSTMENT".equals(rawType)) {
            type = MovementType.ADJUSTMENT;
            resultingStock = request.quantity();
        } else {
            throw new BusinessValidationException("Tipo de movimiento no soportado: " + rawType);
        }

        sourceBalance.setQuantity(resultingStock);
        balanceRepository.save(sourceBalance);

        StockMovement movement = new StockMovement();
        movement.setReferenceCode(refCode);
        movement.setProduct(product);
        movement.setWarehouse(warehouse);
        movement.setType(type);
        movement.setQuantity(request.quantity());
        movement.setUnitCost(unitCost);
        movement.setPreviousStock(previousStock);
        movement.setResultingStock(resultingStock);
        movement.setReason(request.reason().trim());
        movement.setPerformedBy(performedBy);

        return toMovementDto(movementRepository.save(movement));
    }

    public static String computeStockStatus(int currentStock, int minStock, boolean singleWarehouseScope) {
        int effectiveMin = singleWarehouseScope ? Math.max(1, (int) Math.ceil(minStock * 0.4)) : minStock;
        if (currentStock <= 0) {
            return "OUT_OF_STOCK";
        }
        if (currentStock < effectiveMin) {
            return "CRITICAL";
        }
        if (currentStock <= Math.ceil(effectiveMin * 1.4)) {
            return "LOW";
        }
        return "OPTIMAL";
    }

    public static BigDecimal computeMarginPercent(BigDecimal costPrice, BigDecimal salePrice) {
        if (salePrice == null || salePrice.compareTo(BigDecimal.ZERO) <= 0) {
            return BigDecimal.ZERO;
        }
        return salePrice.subtract(costPrice)
            .multiply(new BigDecimal("100"))
            .divide(salePrice, 2, RoundingMode.HALF_UP);
    }

    private String generateReference(String type) {
        String prefix = switch (type) {
            case "IN" -> "OC";
            case "OUT" -> "GD";
            case "TRANSFER" -> "TR";
            default -> "AJ";
        };
        int randomSuffix = 1000 + new Random().nextInt(9000);
        return prefix + "-" + Year.now().getValue() + "-" + randomSuffix;
    }

    private StockMovementDto toMovementDto(StockMovement m) {
        return new StockMovementDto(
            m.getId(),
            m.getReferenceCode(),
            m.getProduct().getId(),
            m.getProduct().getSku(),
            m.getProduct().getName(),
            m.getWarehouse().getId(),
            m.getWarehouse().getName(),
            m.getTargetWarehouse() != null ? m.getTargetWarehouse().getId() : null,
            m.getTargetWarehouse() != null ? m.getTargetWarehouse().getName() : null,
            m.getType(),
            m.getQuantity(),
            m.getUnitCost(),
            m.getPreviousStock(),
            m.getResultingStock(),
            m.getReason(),
            m.getPerformedBy(),
            m.getCreatedAt()
        );
    }
}
