package com.quoteflow.erp.application.service;

import com.quoteflow.erp.application.dto.CreateQuoteRequest;
import com.quoteflow.erp.application.dto.QuoteDto;
import com.quoteflow.erp.domain.exception.ResourceNotFoundException;
import com.quoteflow.erp.domain.model.*;
import com.quoteflow.erp.domain.repository.ProductRepository;
import com.quoteflow.erp.domain.repository.QuoteRepository;
import com.quoteflow.erp.domain.repository.WarehouseRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.Year;
import java.util.List;

@Service
public class QuoteService {

    private final QuoteRepository quoteRepository;
    private final ProductRepository productRepository;
    private final WarehouseRepository warehouseRepository;
    private final BigDecimal igvRate;

    public QuoteService(
        QuoteRepository quoteRepository,
        ProductRepository productRepository,
        WarehouseRepository warehouseRepository,
        @Value("${app.tax.igv-rate:0.18}") BigDecimal igvRate
    ) {
        this.quoteRepository = quoteRepository;
        this.productRepository = productRepository;
        this.warehouseRepository = warehouseRepository;
        this.igvRate = igvRate;
    }

    @Transactional(readOnly = true)
    public List<QuoteDto> listQuotes() {
        return quoteRepository.findAllOrderByCreatedAtDesc().stream()
            .map(this::toDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public QuoteDto getQuote(Long id) {
        Quote quote = quoteRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Cotización no encontrada con ID: " + id));
        return toDto(quote);
    }

    @Transactional
    public QuoteDto createQuote(CreateQuoteRequest request) {
        Warehouse warehouse = warehouseRepository.findById(request.warehouseId())
            .orElseThrow(() -> new ResourceNotFoundException("Almacén no encontrado: " + request.warehouseId()));

        Quote quote = new Quote();
        long nextSeq = quoteRepository.count() + 41;
        quote.setQuoteCode("COT-" + Year.now().getValue() + "-" + String.format("%04d", nextSeq));
        quote.setCustomerName(request.customerName().trim());
        quote.setCustomerRuc(request.customerRuc().trim());
        quote.setCustomerEmail(request.customerEmail() != null ? request.customerEmail().trim() : null);
        quote.setWarehouse(warehouse);
        quote.setCurrency("PEN");
        quote.setStatus(QuoteStatus.SENT);
        quote.setValidUntil(request.validUntil() != null ? request.validUntil() : LocalDate.now().plusDays(15));
        quote.setNotes(request.notes());

        BigDecimal globalDiscountPct = request.discountPercent() != null
            ? request.discountPercent().setScale(2, RoundingMode.HALF_UP)
            : BigDecimal.ZERO;

        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal totalCost = BigDecimal.ZERO;

        for (CreateQuoteRequest.CreateQuoteItemRequest itemReq : request.items()) {
            Product product = productRepository.findById(itemReq.productId())
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado: " + itemReq.productId()));

            BigDecimal unitPrice = itemReq.unitPrice() != null
                ? itemReq.unitPrice().setScale(2, RoundingMode.HALF_UP)
                : product.getSalePrice();
            BigDecimal itemDiscountPct = itemReq.discountPercent() != null
                ? itemReq.discountPercent().setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

            BigDecimal qty = BigDecimal.valueOf(itemReq.quantity());
            BigDecimal rawLine = unitPrice.multiply(qty);
            BigDecimal discountFactor = BigDecimal.ONE.subtract(
                itemDiscountPct.divide(new BigDecimal("100"), 6, RoundingMode.HALF_UP)
            );
            BigDecimal lineSubtotal = rawLine.multiply(discountFactor).setScale(2, RoundingMode.HALF_UP);
            BigDecimal lineCost = product.getCostPrice().multiply(qty).setScale(2, RoundingMode.HALF_UP);
            BigDecimal lineMargin = lineSubtotal.subtract(lineCost).setScale(2, RoundingMode.HALF_UP);

            QuoteItem item = new QuoteItem();
            item.setProduct(product);
            item.setProductSku(product.getSku());
            item.setProductName(product.getName());
            item.setQuantity(itemReq.quantity());
            item.setUnitCost(product.getCostPrice());
            item.setUnitPrice(unitPrice);
            item.setDiscountPercent(itemDiscountPct);
            item.setLineSubtotal(lineSubtotal);
            item.setLineCost(lineCost);
            item.setLineMargin(lineMargin);
            quote.addItem(item);

            subtotal = subtotal.add(lineSubtotal);
            totalCost = totalCost.add(lineCost);
        }

        BigDecimal discountAmount = subtotal
            .multiply(globalDiscountPct)
            .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
        BigDecimal netBase = subtotal.subtract(discountAmount).setScale(2, RoundingMode.HALF_UP);
        BigDecimal igvAmount = netBase.multiply(igvRate).setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalAmount = netBase.add(igvAmount).setScale(2, RoundingMode.HALF_UP);
        BigDecimal grossMarginAmount = netBase.subtract(totalCost).setScale(2, RoundingMode.HALF_UP);
        BigDecimal grossMarginPercent = netBase.compareTo(BigDecimal.ZERO) > 0
            ? grossMarginAmount.multiply(new BigDecimal("100")).divide(netBase, 2, RoundingMode.HALF_UP)
            : BigDecimal.ZERO;

        quote.setSubtotal(subtotal.setScale(2, RoundingMode.HALF_UP));
        quote.setDiscountPercent(globalDiscountPct);
        quote.setDiscountAmount(discountAmount);
        quote.setIgvRate(igvRate.setScale(4, RoundingMode.HALF_UP));
        quote.setIgvAmount(igvAmount);
        quote.setTotalAmount(totalAmount);
        quote.setTotalCost(totalCost.setScale(2, RoundingMode.HALF_UP));
        quote.setGrossMarginAmount(grossMarginAmount);
        quote.setGrossMarginPercent(grossMarginPercent);

        return toDto(quoteRepository.save(quote));
    }

    @Transactional
    public QuoteDto updateStatus(Long id, QuoteStatus status) {
        Quote quote = quoteRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Cotización no encontrada con ID: " + id));
        quote.setStatus(status);
        return toDto(quoteRepository.save(quote));
    }

    private QuoteDto toDto(Quote q) {
        List<QuoteDto.QuoteItemDto> itemDtos = q.getItems().stream()
            .map(i -> new QuoteDto.QuoteItemDto(
                i.getId(),
                i.getProduct().getId(),
                i.getProductSku(),
                i.getProductName(),
                i.getQuantity(),
                i.getUnitCost(),
                i.getUnitPrice(),
                i.getDiscountPercent(),
                i.getLineSubtotal(),
                i.getLineCost(),
                i.getLineMargin()
            ))
            .toList();

        return new QuoteDto(
            q.getId(),
            q.getQuoteCode(),
            q.getCustomerName(),
            q.getCustomerRuc(),
            q.getCustomerEmail(),
            q.getWarehouse().getId(),
            q.getWarehouse().getName(),
            q.getCurrency(),
            q.getSubtotal(),
            q.getDiscountPercent(),
            q.getDiscountAmount(),
            q.getIgvRate(),
            q.getIgvAmount(),
            q.getTotalAmount(),
            q.getTotalCost(),
            q.getGrossMarginAmount(),
            q.getGrossMarginPercent(),
            q.getStatus(),
            q.getValidUntil(),
            q.getNotes(),
            itemDtos,
            q.getCreatedAt()
        );
    }
}
