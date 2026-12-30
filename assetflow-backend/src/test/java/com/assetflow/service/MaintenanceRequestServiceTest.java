package com.assetflow.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.assetflow.dto.MaintenanceRequestCreateRequest;
import com.assetflow.dto.MaintenanceRequestResponse;
import com.assetflow.dto.MaintenanceRequestStatusUpdateRequest;
import com.assetflow.entity.Asset;
import com.assetflow.entity.Category;
import com.assetflow.entity.MaintenanceRequest;
import com.assetflow.entity.User;
import com.assetflow.enums.AssetStatus;
import com.assetflow.enums.MaintenancePriority;
import com.assetflow.enums.MaintenanceStatus;
import com.assetflow.enums.Role;
import com.assetflow.exception.ConflictException;
import com.assetflow.exception.ResourceNotFoundException;
import com.assetflow.repository.AssetRepository;
import com.assetflow.repository.AssignmentRepository;
import com.assetflow.repository.MaintenanceRequestRepository;
import com.assetflow.repository.UserRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

@ExtendWith(MockitoExtension.class)
class MaintenanceRequestServiceTest {

    @Mock
    private MaintenanceRequestRepository maintenanceRequestRepository;

    @Mock
    private AssetRepository assetRepository;

    @Mock
    private AssignmentRepository assignmentRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private MaintenanceRequestService maintenanceRequestService;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    private User authenticateAs(long id, String email, Role role) {
        User user = new User(id, "User " + id, email, "hash", role);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(email, null, List.of())
        );
        when(userRepository.findByEmail(email)).thenReturn(Optional.of(user));
        return user;
    }

    private Asset makeAsset(long id, AssetStatus status) {
        Category cat = new Category(1L, "Laptops", "Work laptops");
        return new Asset(id, "LAP-" + id, "ThinkPad", cat, "Lenovo", status);
    }

    @Test
    void createsRequestOnAssignedAssetAndDefaultsPriorityToMedium() {
        User staff = authenticateAs(1L, "staff@company.com", Role.IT_STAFF);
        Asset asset = makeAsset(10L, AssetStatus.ASSIGNED);

        when(assetRepository.findById(10L)).thenReturn(Optional.of(asset));
        when(maintenanceRequestRepository.save(any(MaintenanceRequest.class))).thenAnswer(inv -> {
            MaintenanceRequest req = inv.getArgument(0);
            req.setId(50L);
            return req;
        });

        MaintenanceRequestResponse res = maintenanceRequestService.createRequest(
                new MaintenanceRequestCreateRequest(10L, "Screen flickering", "Flickers on wake", null)
        );

        assertThat(res.id()).isEqualTo(50L);
        assertThat(res.status()).isEqualTo(MaintenanceStatus.OPEN);
        assertThat(res.priority()).isEqualTo(MaintenancePriority.MEDIUM);
        assertThat(res.reportedById()).isEqualTo(staff.getId());
        assertThat(res.reportedDate()).isEqualTo(LocalDate.now());
        assertThat(asset.getStatus()).isEqualTo(AssetStatus.UNDER_MAINTENANCE);
        verify(assetRepository).save(asset);
    }

    @Test
    void rejectsRequestWhenAssetAlreadyUnderMaintenance() {
        authenticateAs(1L, "staff@company.com", Role.IT_STAFF);
        Asset asset = makeAsset(10L, AssetStatus.UNDER_MAINTENANCE);
        when(assetRepository.findById(10L)).thenReturn(Optional.of(asset));

        assertThatThrownBy(() -> maintenanceRequestService.createRequest(
                new MaintenanceRequestCreateRequest(10L, "Fault", "Details", MaintenancePriority.HIGH)
        ))
                .isInstanceOf(ConflictException.class)
                .hasMessage("Asset already has an open maintenance request");
    }

    @Test
    void rejectsRequestForExpiredAsset() {
        authenticateAs(1L, "staff@company.com", Role.IT_STAFF);
        Asset asset = makeAsset(10L, AssetStatus.EXPIRED);
        when(assetRepository.findById(10L)).thenReturn(Optional.of(asset));

        assertThatThrownBy(() -> maintenanceRequestService.createRequest(
                new MaintenanceRequestCreateRequest(10L, "Fault", "Details", MaintenancePriority.LOW)
        ))
                .isInstanceOf(ConflictException.class)
                .hasMessage("An expired asset cannot be sent to maintenance");
    }

    @Test
    void resolvesInProgressRequestAndRestoresAssignedWhenActiveLoanExists() {
        User reporter = new User(2L, "Ada", "ada@company.com", "hash", Role.EMPLOYEE);
        Asset asset = makeAsset(10L, AssetStatus.UNDER_MAINTENANCE);
        MaintenanceRequest req = new MaintenanceRequest(
                100L, asset, reporter, "Keyboard issue", "Spacebar stuck",
                MaintenancePriority.HIGH, MaintenanceStatus.IN_PROGRESS,
                LocalDate.of(2026, 12, 20), null, null
        );

        when(maintenanceRequestRepository.findById(100L)).thenReturn(Optional.of(req));
        when(assignmentRepository.existsByAssetIdAndReturnDateIsNull(10L)).thenReturn(true);
        when(maintenanceRequestRepository.save(any(MaintenanceRequest.class))).thenAnswer(inv -> inv.getArgument(0));

        MaintenanceRequestResponse res = maintenanceRequestService.updateStatus(
                100L,
                new MaintenanceRequestStatusUpdateRequest(MaintenanceStatus.RESOLVED, "Replaced keyboard module")
        );

        assertThat(res.status()).isEqualTo(MaintenanceStatus.RESOLVED);
        assertThat(res.resolvedDate()).isEqualTo(LocalDate.now());
        assertThat(res.resolutionNotes()).isEqualTo("Replaced keyboard module");
        assertThat(asset.getStatus()).isEqualTo(AssetStatus.ASSIGNED);
    }

    @Test
    void cancelsOpenRequestAndRestoresAvailableWhenNoActiveLoan() {
        User reporter = new User(2L, "Ada", "ada@company.com", "hash", Role.EMPLOYEE);
        Asset asset = makeAsset(10L, AssetStatus.UNDER_MAINTENANCE);
        MaintenanceRequest req = new MaintenanceRequest(
                101L, asset, reporter, "Minor dent", "Cosmetic only",
                MaintenancePriority.LOW, MaintenanceStatus.OPEN,
                LocalDate.of(2026, 12, 20), null, null
        );

        when(maintenanceRequestRepository.findById(101L)).thenReturn(Optional.of(req));
        when(assignmentRepository.existsByAssetIdAndReturnDateIsNull(10L)).thenReturn(false);
        when(maintenanceRequestRepository.save(any(MaintenanceRequest.class))).thenAnswer(inv -> inv.getArgument(0));

        MaintenanceRequestResponse res = maintenanceRequestService.updateStatus(
                101L,
                new MaintenanceRequestStatusUpdateRequest(MaintenanceStatus.CANCELLED, null)
        );

        assertThat(res.status()).isEqualTo(MaintenanceStatus.CANCELLED);
        assertThat(asset.getStatus()).isEqualTo(AssetStatus.AVAILABLE);
    }

    @Test
    void rejectsResolvingWithoutNotesOrForbiddenTransition() {
        User reporter = new User(2L, "Ada", "ada@company.com", "hash", Role.EMPLOYEE);
        Asset asset = makeAsset(10L, AssetStatus.UNDER_MAINTENANCE);

        MaintenanceRequest inProgress = new MaintenanceRequest(
                102L, asset, reporter, "Battery", "Drains fast",
                MaintenancePriority.MEDIUM, MaintenanceStatus.IN_PROGRESS,
                LocalDate.now(), null, null
        );
        when(maintenanceRequestRepository.findById(102L)).thenReturn(Optional.of(inProgress));

        assertThatThrownBy(() -> maintenanceRequestService.updateStatus(
                102L,
                new MaintenanceRequestStatusUpdateRequest(MaintenanceStatus.RESOLVED, "   ")
        )).isInstanceOf(IllegalArgumentException.class);

        MaintenanceRequest open = new MaintenanceRequest(
                103L, asset, reporter, "Screen", "Dead pixel",
                MaintenancePriority.LOW, MaintenanceStatus.OPEN,
                LocalDate.now(), null, null
        );
        when(maintenanceRequestRepository.findById(103L)).thenReturn(Optional.of(open));

        assertThatThrownBy(() -> maintenanceRequestService.updateStatus(
                103L,
                new MaintenanceRequestStatusUpdateRequest(MaintenanceStatus.RESOLVED, "Done")
        )).isInstanceOf(ConflictException.class);
    }

    @Test
    void employeeCannotViewAnotherUsersMaintenanceRequest() {
        authenticateAs(2L, "emp@company.com", Role.EMPLOYEE);
        User other = new User(3L, "Other", "other@company.com", "hash", Role.EMPLOYEE);
        Asset asset = makeAsset(10L, AssetStatus.UNDER_MAINTENANCE);
        MaintenanceRequest req = new MaintenanceRequest(
                104L, asset, other, "Trackpad", "Unresponsive",
                MaintenancePriority.MEDIUM, MaintenanceStatus.OPEN,
                LocalDate.now(), null, null
        );
        when(maintenanceRequestRepository.findById(104L)).thenReturn(Optional.of(req));

        assertThatThrownBy(() -> maintenanceRequestService.getById(104L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void getAllScopesEmployeeToOwnRequestsAndAppliesFilters() {
        User emp = authenticateAs(2L, "emp@company.com", Role.EMPLOYEE);
        Asset assetA = makeAsset(10L, AssetStatus.UNDER_MAINTENANCE);
        Asset assetB = makeAsset(11L, AssetStatus.AVAILABLE);

        MaintenanceRequest match = new MaintenanceRequest(
                1L, assetA, emp, "Open fault", "Desc",
                MaintenancePriority.HIGH, MaintenanceStatus.OPEN,
                LocalDate.of(2026, 12, 29), null, null
        );
        MaintenanceRequest wrongAsset = new MaintenanceRequest(
                2L, assetB, emp, "Other asset open", "Desc",
                MaintenancePriority.LOW, MaintenanceStatus.OPEN,
                LocalDate.of(2026, 12, 28), null, null
        );
        MaintenanceRequest wrongStatus = new MaintenanceRequest(
                3L, assetA, emp, "Already resolved", "Desc",
                MaintenancePriority.LOW, MaintenanceStatus.RESOLVED,
                LocalDate.of(2026, 12, 27), LocalDate.of(2026, 12, 28), "Fixed"
        );

        when(maintenanceRequestRepository.findByReportedByOrderByReportedDateDesc(emp))
                .thenReturn(List.of(match, wrongAsset, wrongStatus));

        List<MaintenanceRequestResponse> filtered = maintenanceRequestService.getAll(MaintenanceStatus.OPEN, 10L);

        assertThat(filtered).extracting(MaintenanceRequestResponse::id).containsExactly(1L);
    }

    @Test
    void rejectsBackwardAndTerminalTransitions() {
        User reporter = new User(2L, "Ada", "ada@company.com", "hash", Role.EMPLOYEE);
        Asset asset = makeAsset(10L, AssetStatus.AVAILABLE);

        MaintenanceRequest resolved = new MaintenanceRequest(
                201L, asset, reporter, "Done", "Fixed",
                MaintenancePriority.LOW, MaintenanceStatus.RESOLVED,
                LocalDate.now(), LocalDate.now(), "Replaced cable"
        );
        when(maintenanceRequestRepository.findById(201L)).thenReturn(Optional.of(resolved));
        assertThatThrownBy(() -> maintenanceRequestService.updateStatus(
                201L, new MaintenanceRequestStatusUpdateRequest(MaintenanceStatus.IN_PROGRESS, null)
        )).isInstanceOf(ConflictException.class);

        MaintenanceRequest cancelled = new MaintenanceRequest(
                202L, asset, reporter, "Void", "Not needed",
                MaintenancePriority.LOW, MaintenanceStatus.CANCELLED,
                LocalDate.now(), null, "Duplicate"
        );
        when(maintenanceRequestRepository.findById(202L)).thenReturn(Optional.of(cancelled));
        assertThatThrownBy(() -> maintenanceRequestService.updateStatus(
                202L, new MaintenanceRequestStatusUpdateRequest(MaintenanceStatus.OPEN, null)
        )).isInstanceOf(ConflictException.class);

        MaintenanceRequest inProgress = new MaintenanceRequest(
                203L, asset, reporter, "Repairing", "In bench",
                MaintenancePriority.HIGH, MaintenanceStatus.IN_PROGRESS,
                LocalDate.now(), null, null
        );
        when(maintenanceRequestRepository.findById(203L)).thenReturn(Optional.of(inProgress));
        assertThatThrownBy(() -> maintenanceRequestService.updateStatus(
                203L, new MaintenanceRequestStatusUpdateRequest(MaintenanceStatus.OPEN, null)
        )).isInstanceOf(ConflictException.class);
    }

    @Test
    void cancelsRequestAndPersistsOptionalNotes() {
        User reporter = new User(2L, "Ada", "ada@company.com", "hash", Role.EMPLOYEE);
        Asset asset = makeAsset(10L, AssetStatus.UNDER_MAINTENANCE);
        MaintenanceRequest req = new MaintenanceRequest(
                204L, asset, reporter, "Noisy fan", "Check fan",
                MaintenancePriority.MEDIUM, MaintenanceStatus.IN_PROGRESS,
                LocalDate.of(2026, 12, 20), null, null
        );

        when(maintenanceRequestRepository.findById(204L)).thenReturn(Optional.of(req));
        when(assignmentRepository.existsByAssetIdAndReturnDateIsNull(10L)).thenReturn(true);
        when(maintenanceRequestRepository.save(any(MaintenanceRequest.class))).thenAnswer(inv -> inv.getArgument(0));

        MaintenanceRequestResponse res = maintenanceRequestService.updateStatus(
                204L,
                new MaintenanceRequestStatusUpdateRequest(MaintenanceStatus.CANCELLED, "False alarm")
        );

        assertThat(res.status()).isEqualTo(MaintenanceStatus.CANCELLED);
        assertThat(res.resolutionNotes()).isEqualTo("False alarm");
        assertThat(res.resolvedDate()).isNull();
        assertThat(asset.getStatus()).isEqualTo(AssetStatus.ASSIGNED);
    }
}
