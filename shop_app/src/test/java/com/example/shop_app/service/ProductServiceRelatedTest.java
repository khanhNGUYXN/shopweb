package com.example.shop_app.service;

import com.example.shop_app.entity.Category;
import com.example.shop_app.entity.Product;
import com.example.shop_app.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductServiceRelatedTest {

    @Mock
    private ProductRepository productRepository;

    @InjectMocks
    private ProductService productService;

    private Category sampleCategory;
    private Product currentProduct;
    private Product related1;
    private Product related2;

    @BeforeEach
    void setUp() {
        sampleCategory = new Category();
        sampleCategory.setId(2);
        sampleCategory.setName("Áo sơ mi");

        currentProduct = new Product();
        currentProduct.setId(6002);
        currentProduct.setName("Turtle Check Shirt");
        currentProduct.setPrice(BigDecimal.valueOf(300000));
        currentProduct.setCategory(sampleCategory);

        related1 = new Product();
        related1.setId(6005);
        related1.setName("Puma Grey T-shirt");
        related1.setPrice(BigDecimal.valueOf(418000));
        related1.setCategory(sampleCategory);

        related2 = new Product();
        related2.setId(6006);
        related2.setName("Inkfruit Reaction T-shirt");
        related2.setPrice(BigDecimal.valueOf(404000));
        related2.setCategory(sampleCategory);
    }

    @Test
    void testGetRelatedProducts_Success() {
        when(productRepository.findById(6002)).thenReturn(Optional.of(currentProduct));
        when(productRepository.findRelatedProducts(2, 6002, 4)).thenReturn(Arrays.asList(related1, related2));

        List<Product> result = productService.getRelatedProducts(6002, 4);

        assertNotNull(result);
        assertEquals(2, result.size());
        assertEquals(6005, result.get(0).getId());
        assertEquals(6006, result.get(1).getId());
        verify(productRepository, times(1)).findRelatedProducts(2, 6002, 4);
    }

    @Test
    void testGetRelatedProducts_NullCategory_ReturnsEmptyList() {
        Product productWithoutCat = new Product();
        productWithoutCat.setId(9999);
        productWithoutCat.setCategory(null);

        when(productRepository.findById(9999)).thenReturn(Optional.of(productWithoutCat));

        List<Product> result = productService.getRelatedProducts(9999, 4);

        assertNotNull(result);
        assertTrue(result.isEmpty());
        verify(productRepository, never()).findRelatedProducts(anyInt(), anyInt(), anyInt());
    }
}
