package com.assetflow.controller;

import com.assetflow.dto.MaintenanceRequestCreateRequest;
import com.assetflow.dto.MaintenanceRequestResponse;
import com.assetflow.dto.MaintenanceRequestStatusUpdateRequest;
import com.assetflow.enums.MaintenanceStatus;
import com.assetflow.service.MaintenanceRequestService;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/maintenance-requests")
@RequiredArgsConstructor
public class MaintenanceRequestController {

    private final MaintenanceRequestService maintenanceRequestService;

    @PostMapping
    public ResponseEntity<MaintenanceRequestResponse> createRequest(
            @Valid @RequestBody MaintenanceRequestCreateRequest request
    ) {
        MaintenanceRequestResponse created = maintenanceRequestService.createRequest(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    public ResponseEntity<List<MaintenanceRequestResponse>> getAll(
            @RequestParam(required = false) MaintenanceStatus status,
            @RequestParam(required = false) Long assetId
    ) {
        return ResponseEntity.ok(maintenanceRequestService.getAll(status, assetId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<MaintenanceRequestResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(maintenanceRequestService.getById(id));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<MaintenanceRequestResponse> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody MaintenanceRequestStatusUpdateRequest request
    ) {
        return ResponseEntity.ok(maintenanceRequestService.updateStatus(id, request));
    }
}
