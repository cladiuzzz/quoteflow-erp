package com.quoteflow.erp.infrastructure.persistence.jpa;

import com.quoteflow.erp.domain.model.Quote;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface QuoteJpaRepository extends JpaRepository<Quote, Long> {
    @EntityGraph(attributePaths = {"warehouse", "items"})
    List<Quote> findAllByOrderByCreatedAtDesc();

    @Override
    @EntityGraph(attributePaths = {"warehouse", "items"})
    Optional<Quote> findById(Long id);
}
