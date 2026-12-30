package com.assetflow.controller;

import com.assetflow.dto.AssignAssetRequest;
import com.assetflow.dto.ReturnAssetRequest;
import com.assetflow.entity.Assignment;
import com.assetflow.service.AssignmentService;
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
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/assignments")
@RequiredArgsConstructor
public class AssignmentController {

    private final AssignmentService assignmentService;

    @PostMapping
    public ResponseEntity<Assignment> assignAsset(@Valid @RequestBody AssignAssetRequest request) {
        Assignment assignment = assignmentService.assignAsset(
                request.assetId(),
                request.employeeId(),
                request.assignedDate()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(assignment);
    }

    @PutMapping("/{id}/return")
    public ResponseEntity<Assignment> returnAsset(
            @PathVariable Long id,
            @Valid @RequestBody ReturnAssetRequest request
    ) {
        Assignment assignment = assignmentService.returnAsset(id, request.returnDate());
        return ResponseEntity.ok(assignment);
    }

    @GetMapping
    public ResponseEntity<List<Assignment>> getAllAssignments() {
        return ResponseEntity.ok(assignmentService.getAllAssignments());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Assignment> getAssignmentById(@PathVariable Long id) {
        return ResponseEntity.ok(assignmentService.getAssignmentById(id));
    }

    @GetMapping("/active")
    public ResponseEntity<List<Assignment>> getActiveAssignments() {
        return ResponseEntity.ok(assignmentService.getActiveAssignments());
    }

    @GetMapping("/employee/{empId}")
    public ResponseEntity<List<Assignment>> getAssignmentsByEmployee(@PathVariable Long empId) {
        return ResponseEntity.ok(assignmentService.getAssignmentsByEmployee(empId));
    }
}
