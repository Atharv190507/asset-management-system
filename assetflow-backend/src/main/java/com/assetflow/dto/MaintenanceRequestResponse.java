package com.assetflow.dto;

import com.assetflow.entity.MaintenanceRequest;
import com.assetflow.enums.MaintenancePriority;
import com.assetflow.enums.MaintenanceStatus;
import java.time.LocalDate;

public record MaintenanceRequestResponse(
        Long id,
        Long assetId,
        String assetCode,
        String assetName,
        Long reportedById,
        String reportedByName,
        String title,
        String description,
        MaintenancePriority priority,
        MaintenanceStatus status,
        LocalDate reportedDate,
        LocalDate resolvedDate,
        String resolutionNotes
) {
    public static MaintenanceRequestResponse from(MaintenanceRequest request) {
        return new MaintenanceRequestResponse(
                request.getId(),
                request.getAsset().getId(),
                request.getAsset().getAssetCode(),
                request.getAsset().getName(),
                request.getReportedBy().getId(),
                request.getReportedBy().getName(),
                request.getTitle(),
                request.getDescription(),
                request.getPriority(),
                request.getStatus(),
                request.getReportedDate(),
                request.getResolvedDate(),
                request.getResolutionNotes()
        );
    }
}
