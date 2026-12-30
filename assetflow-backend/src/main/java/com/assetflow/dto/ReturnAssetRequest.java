package com.assetflow.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record ReturnAssetRequest(
        @NotNull(message = "Return date is required")
        LocalDate returnDate
) {
}
