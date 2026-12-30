package com.assetflow.dto;

import com.assetflow.enums.MaintenanceStatus;
import jakarta.validation.constraints.NotNull;

public record MaintenanceRequestStatusUpdateRequest(
        @NotNull(message = "Status is required")
        MaintenanceStatus status,

        String resolutionNotes
) {
}
