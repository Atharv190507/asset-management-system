package com.assetflow.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.assetflow.config.SecurityConfig;
import com.assetflow.entity.Asset;
import com.assetflow.entity.Assignment;
import com.assetflow.entity.Category;
import com.assetflow.entity.Employee;
import com.assetflow.entity.User;
import com.assetflow.enums.AssetStatus;
import com.assetflow.enums.Role;
import com.assetflow.exception.GlobalExceptionHandler;
import com.assetflow.repository.UserRepository;
import com.assetflow.security.JwtAuthFilter;
import com.assetflow.security.JwtUtil;
import com.assetflow.service.AssetService;
import com.assetflow.service.AssignmentService;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = {
        AuthController.class,
        UserController.class,
        AssetController.class,
        AssignmentController.class
})
@Import({SecurityConfig.class, JwtAuthFilter.class, JwtUtil.class, GlobalExceptionHandler.class})
@TestPropertySource(properties = {
        "jwt.secret=test-secret-key-for-spring-boot-4-webmvc-slice-tests-2026",
        "jwt.expiration=3600000"
})
class AssetFlowWebMvcTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private AssetService assetService;

    @MockitoBean
    private AssignmentService assignmentService;

    @Test
    void unauthenticatedRequestsReturnJson401() throws Exception {
        mockMvc.perform(get("/api/v1/assets"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("Authentication required"));

        mockMvc.perform(get("/api/v1/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("Authentication required"));
    }

    @Test
    void loginReturnsJwtAndUserDetails() throws Exception {
        User admin = new User(1L, "Admin User", "admin@company.com", passwordEncoder.encode("secret123"), Role.ADMIN);
        when(userRepository.findByEmail("admin@company.com")).thenReturn(Optional.of(admin));

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@company.com\",\"password\":\"secret123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.email").value("admin@company.com"))
                .andExpect(jsonPath("$.role").value("ADMIN"));
    }

    @Test
    void authMeReturnsCurrentDbRoleInsteadOfStaleTokenRole() throws Exception {
        String staleAdminToken = jwtUtil.generateToken("user@company.com", "ADMIN");
        User demotedUser = new User(2L, "User", "user@company.com", "hashed", Role.EMPLOYEE);
        when(userRepository.findByEmail("user@company.com")).thenReturn(Optional.of(demotedUser));

        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer " + staleAdminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("EMPLOYEE"));
    }

    @Test
    void employeeRoleForbiddenOnAdminEndpointsButCanReadAssets() throws Exception {
        String employeeToken = jwtUtil.generateToken("emp@company.com", "EMPLOYEE");
        when(assetService.getAllAssets()).thenReturn(List.of());

        mockMvc.perform(get("/api/v1/users")
                        .header("Authorization", "Bearer " + employeeToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("Access denied"));

        mockMvc.perform(post("/api/v1/assets")
                        .header("Authorization", "Bearer " + employeeToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"assetCode\":\"A1\",\"name\":\"Laptop\",\"categoryId\":1,\"brand\":\"Dell\",\"status\":\"AVAILABLE\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/assets")
                        .header("Authorization", "Bearer " + employeeToken))
                .andExpect(status().isOk());
    }

    @Test
    void adminUsersEndpointHidesPasswordField() throws Exception {
        String adminToken = jwtUtil.generateToken("admin@company.com", "ADMIN");
        User user = new User(1L, "Admin", "admin@company.com", "super-secret-hash", Role.ADMIN);
        when(userRepository.findAll()).thenReturn(List.of(user));

        mockMvc.perform(get("/api/v1/users")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].email").value("admin@company.com"))
                .andExpect(jsonPath("$[0].password").doesNotExist());
    }

    @Test
    void validationErrorsReturn400WithFieldErrors() throws Exception {
        String adminToken = jwtUtil.generateToken("admin@company.com", "ADMIN");

        mockMvc.perform(post("/api/v1/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"\",\"email\":\"bad-email\",\"password\":\"123\",\"role\":null}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").isNotEmpty())
                .andExpect(jsonPath("$.fieldErrors.name").isNotEmpty())
                .andExpect(jsonPath("$.fieldErrors.email").isNotEmpty())
                .andExpect(jsonPath("$.fieldErrors.password").isNotEmpty())
                .andExpect(jsonPath("$.fieldErrors.role").isNotEmpty());
    }

    @Test
    void invalidEnumValueReturns400InsteadOf500() throws Exception {
        String adminToken = jwtUtil.generateToken("admin@company.com", "ADMIN");

        mockMvc.perform(post("/api/v1/assets")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"assetCode\":\"A1\",\"name\":\"Laptop\",\"categoryId\":1,\"brand\":\"Dell\",\"status\":\"RETIRED\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Invalid request body or unsupported enum/date value"));
    }

    @Test
    void assignmentsEndpointsSerializeIsoLocalDateUnderJackson3() throws Exception {
        String staffToken = jwtUtil.generateToken("staff@company.com", "IT_STAFF");
        Category category = new Category(1L, "Laptops", "Work laptops");
        Asset asset = new Asset(1L, "LAP-01", "Latitude", category, "Dell", AssetStatus.ASSIGNED);
        Employee employee = new Employee(2L, "Ada", "Lovelace", "ada@company.com", null, "Eng", "Dev", LocalDate.of(2025, 1, 10));
        Assignment assignment = new Assignment(10L, asset, employee, LocalDate.of(2026, 12, 20), null);

        when(assignmentService.assignAsset(any(), any(), any())).thenReturn(assignment);
        when(assignmentService.returnAsset(10L, LocalDate.of(2026, 12, 26))).thenAnswer(inv -> {
            assignment.setReturnDate(LocalDate.of(2026, 12, 26));
            return assignment;
        });

        mockMvc.perform(post("/api/v1/assignments")
                        .header("Authorization", "Bearer " + staffToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"assetId\":1,\"employeeId\":2,\"assignedDate\":\"2026-12-20\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.assignedDate").value("2026-12-20"))
                .andExpect(jsonPath("$.asset.status").value("ASSIGNED"));

        mockMvc.perform(put("/api/v1/assignments/10/return")
                        .header("Authorization", "Bearer " + staffToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"returnDate\":\"2026-12-26\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.returnDate").value("2026-12-26"));
    }
}
