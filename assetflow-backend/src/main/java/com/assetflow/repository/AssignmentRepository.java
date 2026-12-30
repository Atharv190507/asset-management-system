package com.assetflow.repository;

import com.assetflow.entity.Assignment;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AssignmentRepository extends JpaRepository<Assignment, Long> {

    @Override
    @EntityGraph(attributePaths = {"asset", "asset.category", "employee"})
    List<Assignment> findAll();

    @Override
    @EntityGraph(attributePaths = {"asset", "asset.category", "employee"})
    Optional<Assignment> findById(Long id);

    @EntityGraph(attributePaths = {"asset", "asset.category", "employee"})
    List<Assignment> findByEmployeeId(Long employeeId);

    @EntityGraph(attributePaths = {"asset", "asset.category", "employee"})
    List<Assignment> findByAssetId(Long assetId);

    @EntityGraph(attributePaths = {"asset", "asset.category", "employee"})
    List<Assignment> findByReturnDateIsNull();

    List<Assignment> findByAssetIdAndReturnDateIsNull(Long assetId);

    boolean existsByAssetIdAndReturnDateIsNull(Long assetId);
}
