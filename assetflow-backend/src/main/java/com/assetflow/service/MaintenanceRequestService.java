package com.assetflow.service;

import com.assetflow.dto.MaintenanceRequestCreateRequest;
import com.assetflow.dto.MaintenanceRequestResponse;
import com.assetflow.dto.MaintenanceRequestStatusUpdateRequest;
import com.assetflow.entity.Asset;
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
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MaintenanceRequestService {

    private final MaintenanceRequestRepository maintenanceRequestRepository;
    private final AssetRepository assetRepository;
    private final AssignmentRepository assignmentRepository;
    private final UserRepository userRepository;

    @Transactional
    public MaintenanceRequestResponse createRequest(MaintenanceRequestCreateRequest request) {
        User currentUser = getCurrentUser();

        Asset asset = assetRepository.findById(request.assetId())
                .orElseThrow(() -> new ResourceNotFoundException("Asset not found with id: " + request.assetId()));

        if (asset.getStatus() == AssetStatus.UNDER_MAINTENANCE) {
            throw new ConflictException("Asset already has an open maintenance request");
        }
        if (asset.getStatus() == AssetStatus.EXPIRED) {
            throw new ConflictException("An expired asset cannot be sent to maintenance");
        }

        MaintenanceRequest maintenanceRequest = new MaintenanceRequest();
        maintenanceRequest.setAsset(asset);
        maintenanceRequest.setReportedBy(currentUser);
        maintenanceRequest.setTitle(request.title().trim());
        maintenanceRequest.setDescription(request.description().trim());
        maintenanceRequest.setPriority(
                request.priority() != null ? request.priority() : MaintenancePriority.MEDIUM
        );
        maintenanceRequest.setStatus(MaintenanceStatus.OPEN);
        maintenanceRequest.setReportedDate(LocalDate.now());
        maintenanceRequest.setResolvedDate(null);

        asset.setStatus(AssetStatus.UNDER_MAINTENANCE);
        assetRepository.save(asset);

        MaintenanceRequest saved = maintenanceRequestRepository.save(maintenanceRequest);
        return MaintenanceRequestResponse.from(saved);
    }

    @Transactional
    public MaintenanceRequestResponse updateStatus(Long id, MaintenanceRequestStatusUpdateRequest request) {
        MaintenanceRequest existing = maintenanceRequestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Maintenance request not found with id: " + id));

        MaintenanceStatus current = existing.getStatus();
        MaintenanceStatus next = request.status();

        if (!isTransitionAllowed(current, next)) {
            throw new ConflictException(
                    "Invalid maintenance status transition from " + current + " to " + next
            );
        }

        if (next == MaintenanceStatus.RESOLVED) {
            if (!StringUtils.hasText(request.resolutionNotes())) {
                throw new IllegalArgumentException(
                        "Resolution notes are required when resolving a maintenance request"
                );
            }
            existing.setResolutionNotes(request.resolutionNotes().trim());
            existing.setResolvedDate(LocalDate.now());
            restoreAssetStatus(existing.getAsset());
        } else if (next == MaintenanceStatus.CANCELLED) {
            if (StringUtils.hasText(request.resolutionNotes())) {
                existing.setResolutionNotes(request.resolutionNotes().trim());
            }
            restoreAssetStatus(existing.getAsset());
        }

        existing.setStatus(next);
        MaintenanceRequest saved = maintenanceRequestRepository.save(existing);
        return MaintenanceRequestResponse.from(saved);
    }

    public List<MaintenanceRequestResponse> getAll(MaintenanceStatus statusFilter, Long assetIdFilter) {
        User currentUser = getCurrentUser();
        List<MaintenanceRequest> base = isStaffOrAdmin(currentUser)
                ? maintenanceRequestRepository.findAllByOrderByReportedDateDesc()
                : maintenanceRequestRepository.findByReportedByOrderByReportedDateDesc(currentUser);

        return base.stream()
                .filter(req -> statusFilter == null || req.getStatus() == statusFilter)
                .filter(req -> assetIdFilter == null || req.getAsset().getId().equals(assetIdFilter))
                .map(MaintenanceRequestResponse::from)
                .toList();
    }

    public MaintenanceRequestResponse getById(Long id) {
        User currentUser = getCurrentUser();
        MaintenanceRequest existing = maintenanceRequestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Maintenance request not found with id: " + id));

        if (!isStaffOrAdmin(currentUser) && !existing.getReportedBy().getId().equals(currentUser.getId())) {
            throw new ResourceNotFoundException("Maintenance request not found with id: " + id);
        }

        return MaintenanceRequestResponse.from(existing);
    }

    private boolean isTransitionAllowed(MaintenanceStatus current, MaintenanceStatus next) {
        return switch (current) {
            case OPEN -> next == MaintenanceStatus.IN_PROGRESS || next == MaintenanceStatus.CANCELLED;
            case IN_PROGRESS -> next == MaintenanceStatus.RESOLVED || next == MaintenanceStatus.CANCELLED;
            case RESOLVED, CANCELLED -> false;
        };
    }

    private void restoreAssetStatus(Asset asset) {
        boolean hasActiveAssignment = assignmentRepository.existsByAssetIdAndReturnDateIsNull(asset.getId());
        asset.setStatus(hasActiveAssignment ? AssetStatus.ASSIGNED : AssetStatus.AVAILABLE);
        assetRepository.save(asset);
    }

    private boolean isStaffOrAdmin(User user) {
        return user.getRole() == Role.ADMIN || user.getRole() == Role.IT_STAFF;
    }

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !StringUtils.hasText(authentication.getName())) {
            throw new ResourceNotFoundException("Authenticated user not found");
        }
        String email = authentication.getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));
    }
}
