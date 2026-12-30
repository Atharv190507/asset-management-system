package com.assetflow.dto;

import com.assetflow.entity.Asset;
import com.assetflow.enums.AssetStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AssetRequest(
        @NotBlank(message = "Asset code is required")
        @Size(max = 20, message = "Asset code cannot exceed 20 characters")
        String assetCode,

        @NotBlank(message = "Asset name is required")
        @Size(max = 100, message = "Asset name cannot exceed 100 characters")
        String name,

        @NotNull(message = "Category ID is required")
        Long categoryId,

        @NotBlank(message = "Brand is required")
        @Size(max = 50, message = "Brand cannot exceed 50 characters")
        String brand,

        @NotNull(message = "Status is required")
        AssetStatus status
) {
    public Asset toEntity() {
        Asset asset = new Asset();
        asset.setAssetCode(this.assetCode);
        asset.setName(this.name);
        asset.setBrand(this.brand);
        asset.setStatus(this.status);
        return asset;
    }
}
