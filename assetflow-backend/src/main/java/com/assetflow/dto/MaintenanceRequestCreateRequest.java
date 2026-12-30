package com.assetflow.dto;

import com.assetflow.enums.MaintenancePriority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record MaintenanceRequestCreateRequest(
        @NotNull(message = "Asset ID is required")
        Long assetId,

        @NotBlank(message = "Title is required")
        @Size(max = 100, message = "Title cannot exceed 100 characters")
        String title,

        @NotBlank(message = "Description is required")
        String description,

        MaintenancePriority priority
) {
}
