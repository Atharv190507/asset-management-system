package com.assetflow.service;

import com.assetflow.entity.Asset;
import com.assetflow.entity.Assignment;
import com.assetflow.entity.Employee;
import com.assetflow.enums.AssetStatus;
import com.assetflow.exception.ResourceNotFoundException;
import com.assetflow.repository.AssetRepository;
import com.assetflow.repository.AssignmentRepository;
import com.assetflow.repository.EmployeeRepository;
import java.time.LocalDate;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AssignmentService {

    private final AssignmentRepository assignmentRepository;
    private final AssetRepository assetRepository;
    private final EmployeeRepository employeeRepository;

    @Transactional
    public Assignment assignAsset(Long assetId, Long employeeId, LocalDate assignedDate) {
        Asset asset = assetRepository.findById(assetId)
                .orElseThrow(() -> new ResourceNotFoundException("Asset not found with id: " + assetId));

        if (asset.getStatus() != AssetStatus.AVAILABLE) {
            throw new IllegalStateException(
                    "Cannot assign this asset. Current status: " + asset.getStatus()
                            + ". Only AVAILABLE assets can be assigned.");
        }

        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found with id: " + employeeId));

        Assignment assignment = new Assignment();
        assignment.setAsset(asset);
        assignment.setEmployee(employee);
        assignment.setAssignedDate(assignedDate);
        assignment.setReturnDate(null);

        asset.setStatus(AssetStatus.ASSIGNED);
        assetRepository.save(asset);

        return assignmentRepository.save(assignment);
    }

    @Transactional
    public Assignment returnAsset(Long assignmentId, LocalDate returnDate) {
        Assignment assignment = assignmentRepository.findById(assignmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Assignment not found with id: " + assignmentId));

        if (assignment.getReturnDate() != null) {
            throw new IllegalStateException(
                    "This asset was already returned on: " + assignment.getReturnDate());
        }

        if (returnDate.isBefore(assignment.getAssignedDate())) {
            throw new IllegalArgumentException(
                    "Return date cannot be before assigned date (" + assignment.getAssignedDate() + ")");
        }

        assignment.setReturnDate(returnDate);

        Asset asset = assignment.getAsset();
        asset.setStatus(AssetStatus.AVAILABLE);
        assetRepository.save(asset);

        return assignmentRepository.save(assignment);
    }

    public List<Assignment> getAllAssignments() {
        return assignmentRepository.findAll();
    }

    public Assignment getAssignmentById(Long id) {
        return assignmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Assignment not found with id: " + id));
    }

    public List<Assignment> getActiveAssignments() {
        return assignmentRepository.findByReturnDateIsNull();
    }

    public List<Assignment> getAssignmentsByEmployee(Long employeeId) {
        return assignmentRepository.findByEmployeeId(employeeId);
    }
}
