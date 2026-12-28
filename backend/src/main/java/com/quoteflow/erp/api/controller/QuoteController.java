package com.quoteflow.erp.api.controller;

import com.quoteflow.erp.application.dto.CreateQuoteRequest;
import com.quoteflow.erp.application.dto.QuoteDto;
import com.quoteflow.erp.application.service.QuoteService;
import com.quoteflow.erp.domain.model.QuoteStatus;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/quotes")
@Tag(name = "Cotizaciones B2B", description = "Creación y seguimiento de cotizaciones con cálculo automático de descuento, IGV 18% y margen bruto")
public class QuoteController {

    private final QuoteService quoteService;

    public QuoteController(QuoteService quoteService) {
        this.quoteService = quoteService;
    }

    @GetMapping
    @Operation(summary = "Listar cotizaciones", description = "Retorna todas las cotizaciones ordenadas por fecha de emisión.")
    public List<QuoteDto> listAll() {
        return quoteService.listQuotes();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtener detalle de cotización por ID")
    public QuoteDto getById(@PathVariable Long id) {
        return quoteService.getQuote(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Crear nueva cotización", description = "Calcula subtotal, descuento, IGV (18%), total y margen bruto automáticamente.")
    public QuoteDto createQuote(@Valid @RequestBody CreateQuoteRequest request) {
        return quoteService.createQuote(request);
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Actualizar estado de cotización")
    public QuoteDto updateStatus(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        QuoteStatus status = QuoteStatus.valueOf(payload.getOrDefault("status", "SENT").toUpperCase());
        return quoteService.updateStatus(id, status);
    }
}
