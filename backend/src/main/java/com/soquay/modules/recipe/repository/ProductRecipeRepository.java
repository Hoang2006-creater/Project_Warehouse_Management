package com.soquay.modules.recipe.repository;

import com.soquay.modules.recipe.entity.ProductRecipe;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ProductRecipeRepository extends JpaRepository<ProductRecipe, Long> {

    @Query("""
            SELECT pr FROM ProductRecipe pr
            JOIN FETCH pr.ingredient ing
            JOIN FETCH ing.unit
            JOIN FETCH pr.unit
            WHERE pr.store.id = :storeId AND pr.product.id = :productId
            ORDER BY pr.id ASC
            """)
    List<ProductRecipe> findByStoreIdAndProductIdWithDetails(
            @Param("storeId") Long storeId,
            @Param("productId") Long productId
    );

    @Query("""
            SELECT pr FROM ProductRecipe pr
            JOIN FETCH pr.product
            JOIN FETCH pr.ingredient ing
            JOIN FETCH ing.unit
            JOIN FETCH pr.unit
            WHERE pr.store.id = :storeId
            ORDER BY pr.product.id ASC, pr.id ASC
            """)
    List<ProductRecipe> findAllByStoreIdWithDetails(@Param("storeId") Long storeId);

    @Modifying(flushAutomatically = true)
    @Query("DELETE FROM ProductRecipe pr WHERE pr.store.id = :storeId AND pr.product.id = :productId")
    void deleteAllByStoreIdAndProductId(
            @Param("storeId") Long storeId,
            @Param("productId") Long productId
    );
}
