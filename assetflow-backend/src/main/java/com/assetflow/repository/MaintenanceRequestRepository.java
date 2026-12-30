package com.assetflow.repository;

import com.assetflow.entity.MaintenanceRequest;
import com.assetflow.entity.User;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface MaintenanceRequestRepository extends JpaRepository<MaintenanceRequest, Long> {

    @EntityGraph(attributePaths = {"asset", "reportedBy"})
    List<MaintenanceRequest> findAllByOrderByReportedDateDesc();

    @EntityGraph(attributePaths = {"asset", "reportedBy"})
    List<MaintenanceRequest> findByReportedByOrderByReportedDateDesc(User reportedBy);

    @Override
    @EntityGraph(attributePaths = {"asset", "reportedBy"})
    Optional<MaintenanceRequest> findById(Long id);
}
