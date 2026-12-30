package com.assetflow.service;

import com.assetflow.entity.Asset;
import com.assetflow.entity.Category;
import com.assetflow.enums.AssetStatus;
import com.assetflow.exception.ResourceNotFoundException;
import com.assetflow.repository.AssetRepository;
import com.assetflow.repository.AssignmentRepository;
import com.assetflow.repository.CategoryRepository;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AssetService {

    private final AssetRepository assetRepository;
    private final CategoryRepository categoryRepository;
    private final AssignmentRepository assignmentRepository;

    @Transactional
    public Asset createAsset(Asset asset, Long categoryId) {
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + categoryId));
        asset.setCategory(category);
        return assetRepository.save(asset);
    }

    public List<Asset> getAllAssets() {
        return assetRepository.findAll();
    }

    public Asset getAssetById(Long id) {
        return assetRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Asset not found with id: " + id));
    }

    @Transactional
    public Asset updateAsset(Long id, Asset assetDetails, Long categoryId) {
        Asset asset = getAssetById(id);
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + categoryId));

        if (assetDetails.getStatus() != AssetStatus.ASSIGNED
                && assignmentRepository.existsByAssetIdAndReturnDateIsNull(id)) {
            throw new IllegalStateException(
                    "Cannot change status while asset has an active assignment. Return the asset first.");
        }

        asset.setAssetCode(assetDetails.getAssetCode());
        asset.setName(assetDetails.getName());
        asset.setCategory(category);
        asset.setBrand(assetDetails.getBrand());
        asset.setStatus(assetDetails.getStatus());

        return assetRepository.save(asset);
    }

    @Transactional
    public void deleteAsset(Long id) {
        Asset asset = getAssetById(id);
        assetRepository.delete(asset);
    }

    public List<Asset> getAssetsByStatus(AssetStatus status) {
        return assetRepository.findByStatus(status);
    }

    public List<Asset> getAssetsByCategory(Long categoryId) {
        if (!categoryRepository.existsById(categoryId)) {
            throw new ResourceNotFoundException("Category not found with id: " + categoryId);
        }
        return assetRepository.findByCategoryId(categoryId);
    }
}
