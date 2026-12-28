package com.quoteflow.erp.api.controller;

import com.quoteflow.erp.application.dto.DashboardSummaryDto;
import com.quoteflow.erp.application.service.DashboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/dashboard")
@Tag(name = "Dashboard Ejecutivo", description = "KPIs consolidados de inventario, alertas de reposición y márgenes comerciales")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/summary")
    @Operation(summary = "Obtener resumen ejecutivo", description = "Retorna valoración de inventario, alertas de stock crítico, serie de movimientos y métricas de cotizaciones.")
    public DashboardSummaryDto getSummary() {
        return dashboardService.getSummary();
    }
}
