package com.quoteflow.erp.infrastructure.persistence.adapter;

import com.quoteflow.erp.domain.model.Product;
import com.quoteflow.erp.domain.repository.ProductRepository;
import com.quoteflow.erp.infrastructure.persistence.jpa.ProductJpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public class ProductRepositoryAdapter implements ProductRepository {

    private final ProductJpaRepository jpaRepository;

    public ProductRepositoryAdapter(ProductJpaRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public List<Product> findAllActive() {
        return jpaRepository.findByActiveTrueOrderBySkuAsc();
    }

    @Override
    public Optional<Product> findById(Long id) {
        return jpaRepository.findById(id);
    }

    @Override
    public Optional<Product> findBySku(String sku) {
        return jpaRepository.findBySku(sku);
    }

    @Override
    public Product save(Product product) {
        return jpaRepository.save(product);
    }
}
