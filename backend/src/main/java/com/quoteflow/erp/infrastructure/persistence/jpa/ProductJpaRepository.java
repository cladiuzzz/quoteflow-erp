package com.quoteflow.erp.infrastructure.persistence.jpa;

import com.quoteflow.erp.domain.model.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ProductJpaRepository extends JpaRepository<Product, Long> {
    List<Product> findByActiveTrueOrderBySkuAsc();
    Optional<Product> findBySku(String sku);
}
