package com.assetflow.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.assetflow.entity.Asset;
import com.assetflow.entity.Category;
import com.assetflow.enums.AssetStatus;
import com.assetflow.repository.AssetRepository;
import com.assetflow.repository.AssignmentRepository;
import com.assetflow.repository.CategoryRepository;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class AssetServiceTest {

    @Mock
    private AssetRepository assetRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private AssignmentRepository assignmentRepository;

    @InjectMocks
    private AssetService assetService;

    @Test
    void createsAssetWithCategory() {
        Category category = new Category(1L, "Laptops", "Work laptops");
        Asset asset = new Asset();
        asset.setAssetCode("LAP-001");
        asset.setName("MacBook Pro");
        asset.setBrand("Apple");
        asset.setStatus(AssetStatus.AVAILABLE);

        when(categoryRepository.findById(1L)).thenReturn(Optional.of(category));
        when(assetRepository.save(any(Asset.class))).thenAnswer(inv -> inv.getArgument(0));

        Asset created = assetService.createAsset(asset, 1L);

        assertThat(created.getCategory()).isSameAs(category);
    }

    @Test
    void preventsChangingStatusWhileAssetIsActivelyAssigned() {
        Category category = new Category(1L, "Laptops", "Work laptops");
        Asset existing = new Asset(5L, "LAP-005", "ThinkPad", category, "Lenovo", AssetStatus.ASSIGNED);
        Asset update = new Asset(null, "LAP-005", "ThinkPad", null, "Lenovo", AssetStatus.AVAILABLE);

        when(assetRepository.findById(5L)).thenReturn(Optional.of(existing));
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(category));
        when(assignmentRepository.existsByAssetIdAndReturnDateIsNull(5L)).thenReturn(true);

        assertThatThrownBy(() -> assetService.updateAsset(5L, update, 1L))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("active assignment");
    }
}
