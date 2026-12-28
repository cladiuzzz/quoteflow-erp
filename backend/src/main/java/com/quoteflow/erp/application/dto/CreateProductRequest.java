package com.quoteflow.erp.application.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record CreateProductRequest(
    @NotBlank @Size(max = 40) String sku,
    @NotBlank @Size(max = 160) String name,
    @Size(max = 500) String description,
    @NotBlank @Size(max = 80) String category,
    @NotBlank @Size(max = 20) String unit,
    @NotNull @DecimalMin("0.00") BigDecimal costPrice,
    @NotNull @DecimalMin("0.00") BigDecimal salePrice,
    @NotNull @Min(0) Integer minStock,
    Long initialWarehouseId,
    @Min(0) Integer initialStock
) {}
