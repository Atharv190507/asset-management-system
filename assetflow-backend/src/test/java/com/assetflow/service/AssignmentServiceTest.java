package com.assetflow.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.assetflow.entity.Asset;
import com.assetflow.entity.Assignment;
import com.assetflow.entity.Employee;
import com.assetflow.enums.AssetStatus;
import com.assetflow.exception.ResourceNotFoundException;
import com.assetflow.repository.AssetRepository;
import com.assetflow.repository.AssignmentRepository;
import com.assetflow.repository.EmployeeRepository;
import java.time.LocalDate;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class AssignmentServiceTest {

    @Mock
    private AssignmentRepository assignmentRepository;

    @Mock
    private AssetRepository assetRepository;

    @Mock
    private EmployeeRepository employeeRepository;

    @InjectMocks
    private AssignmentService assignmentService;

    @Test
    void assignsAvailableAssetAndMarksItAssigned() {
        Asset asset = new Asset();
        asset.setId(1L);
        asset.setStatus(AssetStatus.AVAILABLE);

        Employee employee = new Employee();
        employee.setId(2L);

        LocalDate assignedDate = LocalDate.of(2026, 12, 20);

        when(assetRepository.findById(1L)).thenReturn(Optional.of(asset));
        when(employeeRepository.findById(2L)).thenReturn(Optional.of(employee));
        when(assignmentRepository.save(any(Assignment.class))).thenAnswer(inv -> inv.getArgument(0));

        Assignment result = assignmentService.assignAsset(1L, 2L, assignedDate);

        assertThat(result.getAsset()).isSameAs(asset);
        assertThat(result.getEmployee()).isSameAs(employee);
        assertThat(result.getAssignedDate()).isEqualTo(assignedDate);
        assertThat(result.getReturnDate()).isNull();
        assertThat(asset.getStatus()).isEqualTo(AssetStatus.ASSIGNED);
        verify(assetRepository).save(asset);
    }

    @Test
    void rejectsAssigningNonAvailableAsset() {
        Asset asset = new Asset();
        asset.setId(1L);
        asset.setStatus(AssetStatus.ASSIGNED);

        when(assetRepository.findById(1L)).thenReturn(Optional.of(asset));

        assertThatThrownBy(() -> assignmentService.assignAsset(1L, 2L, LocalDate.of(2026, 12, 20)))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Cannot assign this asset");
    }

    @Test
    void returnsActiveAssetAndMarksItAvailable() {
        Asset asset = new Asset();
        asset.setId(1L);
        asset.setStatus(AssetStatus.ASSIGNED);

        Assignment assignment = new Assignment();
        assignment.setId(10L);
        assignment.setAsset(asset);
        assignment.setAssignedDate(LocalDate.of(2026, 12, 10));

        when(assignmentRepository.findById(10L)).thenReturn(Optional.of(assignment));
        when(assignmentRepository.save(any(Assignment.class))).thenAnswer(inv -> inv.getArgument(0));

        Assignment returned = assignmentService.returnAsset(10L, LocalDate.of(2026, 12, 26));

        assertThat(returned.getReturnDate()).isEqualTo(LocalDate.of(2026, 12, 26));
        assertThat(asset.getStatus()).isEqualTo(AssetStatus.AVAILABLE);
        verify(assetRepository).save(asset);
    }

    @Test
    void rejectsReturningAlreadyReturnedAsset() {
        Assignment assignment = new Assignment();
        assignment.setId(10L);
        assignment.setAssignedDate(LocalDate.of(2026, 12, 10));
        assignment.setReturnDate(LocalDate.of(2026, 12, 15));

        when(assignmentRepository.findById(10L)).thenReturn(Optional.of(assignment));

        assertThatThrownBy(() -> assignmentService.returnAsset(10L, LocalDate.of(2026, 12, 20)))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("already returned");
    }

    @Test
    void rejectsReturnDateBeforeAssignedDate() {
        Assignment assignment = new Assignment();
        assignment.setId(10L);
        assignment.setAssignedDate(LocalDate.of(2026, 12, 20));

        when(assignmentRepository.findById(10L)).thenReturn(Optional.of(assignment));

        assertThatThrownBy(() -> assignmentService.returnAsset(10L, LocalDate.of(2026, 12, 10)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("cannot be before assigned date");
    }

    @Test
    void throwsNotFoundForMissingAssignment() {
        when(assignmentRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> assignmentService.getAssignmentById(99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
