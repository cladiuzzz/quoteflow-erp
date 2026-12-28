package com.quoteflow.erp.application.dto;

public record WarehouseDto(
    Long id,
    String code,
    String name,
    String city,
    String address,
    String managerName,
    boolean active
) {}
