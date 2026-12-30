package com.assetflow.repository;

import com.assetflow.entity.Asset;
import com.assetflow.enums.AssetStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AssetRepository extends JpaRepository<Asset, Long> {

    @Override
    @EntityGraph(attributePaths = "category")
    List<Asset> findAll();

    @Override
    @EntityGraph(attributePaths = "category")
    Optional<Asset> findById(Long id);

    @EntityGraph(attributePaths = "category")
    List<Asset> findByStatus(AssetStatus status);

    @EntityGraph(attributePaths = "category")
    List<Asset> findByCategoryId(Long categoryId);
}
