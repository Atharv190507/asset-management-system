package com.assetflow.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.assetflow.config.SecurityConfig;
import com.assetflow.dto.MaintenanceRequestResponse;
import com.assetflow.enums.MaintenancePriority;
import com.assetflow.enums.MaintenanceStatus;
import com.assetflow.exception.ConflictException;
import com.assetflow.exception.GlobalExceptionHandler;
import com.assetflow.repository.UserRepository;
import com.assetflow.security.JwtAuthFilter;
import com.assetflow.security.JwtUtil;
import com.assetflow.service.MaintenanceRequestService;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = MaintenanceRequestController.class)
@Import({SecurityConfig.class, JwtAuthFilter.class, JwtUtil.class, GlobalExceptionHandler.class})
@TestPropertySource(properties = {
        "jwt.secret=test-secret-key-for-maintenance-webmvc-slice-tests-2026",
        "jwt.expiration=3600000"
})
class MaintenanceRequestWebMvcTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtUtil jwtUtil;

    @MockitoBean
    private MaintenanceRequestService maintenanceRequestService;

    @MockitoBean
    private UserRepository userRepository;

    @Test
    void employeeCanCreateAndListMaintenanceRequestsButCannotUpdateStatus() throws Exception {
        String empToken = jwtUtil.generateToken("emp@company.com", "EMPLOYEE");
        MaintenanceRequestResponse response = new MaintenanceRequestResponse(
                1L, 10L, "LAP-10", "ThinkPad", 2L, "Ada",
                "Broken hinge", "Left hinge loose",
                MaintenancePriority.MEDIUM, MaintenanceStatus.OPEN,
                LocalDate.of(2026, 12, 29), null, null
        );

        when(maintenanceRequestService.createRequest(any())).thenReturn(response);
        when(maintenanceRequestService.getAll(eq(MaintenanceStatus.OPEN), eq(null)))
                .thenReturn(List.of(response));

        mockMvc.perform(post("/api/v1/maintenance-requests")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"assetId\":10,\"title\":\"Broken hinge\",\"description\":\"Left hinge loose\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("OPEN"))
                .andExpect(jsonPath("$.assetCode").value("LAP-10"));

        mockMvc.perform(get("/api/v1/maintenance-requests?status=OPEN")
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1));

        mockMvc.perform(put("/api/v1/maintenance-requests/1/status")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"IN_PROGRESS\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("Access denied"));
    }

    @Test
    void conflictExceptionReturnsHttp409() throws Exception {
        String staffToken = jwtUtil.generateToken("staff@company.com", "IT_STAFF");
        when(maintenanceRequestService.createRequest(any()))
                .thenThrow(new ConflictException("Asset already has an open maintenance request"));

        mockMvc.perform(post("/api/v1/maintenance-requests")
                        .header("Authorization", "Bearer " + staffToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"assetId\":10,\"title\":\"Dup\",\"description\":\"Already open\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("Asset already has an open maintenance request"));
    }

    @Test
    void unauthenticatedMaintenanceRequestReturns401() throws Exception {
        mockMvc.perform(get("/api/v1/maintenance-requests"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("Authentication required"));
    }

    @Test
    void deleteMaintenanceRequestReturns405MethodNotAllowed() throws Exception {
        String adminToken = jwtUtil.generateToken("admin@company.com", "ADMIN");

        mockMvc.perform(delete("/api/v1/maintenance-requests/1")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isMethodNotAllowed());
    }

    @Test
    void invalidStatusFilterReturns400() throws Exception {
        String staffToken = jwtUtil.generateToken("staff@company.com", "IT_STAFF");

        mockMvc.perform(get("/api/v1/maintenance-requests?status=BOGUS")
                        .header("Authorization", "Bearer " + staffToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").exists());
    }
}
