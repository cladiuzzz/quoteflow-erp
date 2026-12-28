package com.quoteflow.erp.domain.repository;

import com.quoteflow.erp.domain.model.Quote;
import java.util.List;
import java.util.Optional;

public interface QuoteRepository {
    List<Quote> findAllOrderByCreatedAtDesc();
    Optional<Quote> findById(Long id);
    long count();
    Quote save(Quote quote);
}
