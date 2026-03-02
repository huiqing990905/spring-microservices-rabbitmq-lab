package com.zenith.product.controller;

import com.zenith.common.result.Result;
import com.zenith.product.dto.CategoryRequest;
import com.zenith.product.dto.ProductRequest;
import com.zenith.product.entity.Category;
import com.zenith.product.entity.Product;
import com.zenith.product.service.ProductService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;

    // ─── Category ────────────────────────────────────────────

    @PostMapping("/categories")
    public Result<Category> createCategory(@Valid @RequestBody CategoryRequest request) {
        return Result.success(productService.createCategory(request));
    }

    @GetMapping("/categories")
    public Result<List<Category>> getAllCategories() {
        return Result.success(productService.getAllCategories());
    }

    @PutMapping("/categories/{id}")
    public Result<Category> updateCategory(@PathVariable Long id,
                                           @Valid @RequestBody CategoryRequest request) {
        return Result.success(productService.updateCategory(id, request));
    }

    @DeleteMapping("/categories/{id}")
    public Result<Void> deleteCategory(@PathVariable Long id) {
        productService.deleteCategory(id);
        return Result.success(null);
    }

    // ─── Product ─────────────────────────────────────────────

    @PostMapping
    public Result<Product> createProduct(@Valid @RequestBody ProductRequest request) {
        return Result.success(productService.createProduct(request));
    }

    @GetMapping("/{id}")
    public Result<Product> getProduct(@PathVariable Long id) {
        return Result.success(productService.getProductById(id));
    }

    @GetMapping
    public Result<Page<Product>> getProducts(Pageable pageable) {
        return Result.success(productService.getProducts(pageable));
    }

    @GetMapping("/category/{categoryId}")
    public Result<Page<Product>> getByCategory(@PathVariable Long categoryId, Pageable pageable) {
        return Result.success(productService.getProductsByCategory(categoryId, pageable));
    }

    @GetMapping("/search")
    public Result<Page<Product>> search(@RequestParam String keyword, Pageable pageable) {
        return Result.success(productService.searchProducts(keyword, pageable));
    }

    @GetMapping("/search/advanced")
    public Result<Page<Product>> advancedSearch(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) java.math.BigDecimal minPrice,
            @RequestParam(required = false) java.math.BigDecimal maxPrice,
            Pageable pageable) {
        return Result.success(productService.searchAdvanced(keyword, categoryId, minPrice, maxPrice, pageable));
    }

    @PutMapping("/{id}")
    public Result<Product> updateProduct(@PathVariable Long id,
                                         @Valid @RequestBody ProductRequest request) {
        return Result.success(productService.updateProduct(id, request));
    }

    @DeleteMapping("/{id}")
    public Result<Void> deleteProduct(@PathVariable Long id) {
        productService.deleteProduct(id);
        return Result.success(null);
    }
}