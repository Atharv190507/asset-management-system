package com.assetflow.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record AssignAssetRequest(
        @NotNull(message = "Asset ID is required")
        Long assetId,

        @NotNull(message = "Employee ID is required")
        Long employeeId,

        @NotNull(message = "Assigned date is required")
        LocalDate assignedDate
) {
}
