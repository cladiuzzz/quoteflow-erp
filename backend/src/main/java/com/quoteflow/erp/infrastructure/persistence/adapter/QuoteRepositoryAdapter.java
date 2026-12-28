package com.quoteflow.erp.infrastructure.persistence.adapter;

import com.quoteflow.erp.domain.model.Quote;
import com.quoteflow.erp.domain.repository.QuoteRepository;
import com.quoteflow.erp.infrastructure.persistence.jpa.QuoteJpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public class QuoteRepositoryAdapter implements QuoteRepository {

    private final QuoteJpaRepository jpaRepository;

    public QuoteRepositoryAdapter(QuoteJpaRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public List<Quote> findAllOrderByCreatedAtDesc() {
        return jpaRepository.findAllByOrderByCreatedAtDesc();
    }

    @Override
    public Optional<Quote> findById(Long id) {
        return jpaRepository.findById(id);
    }

    @Override
    public long count() {
        return jpaRepository.count();
    }

    @Override
    public Quote save(Quote quote) {
        return jpaRepository.save(quote);
    }
}
