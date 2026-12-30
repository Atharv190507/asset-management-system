package com.assetflow;

import com.assetflow.entity.User;
import com.assetflow.enums.Role;
import com.assetflow.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.util.StringUtils;

@SpringBootApplication
@Slf4j
public class AssetFlowBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(AssetFlowBackendApplication.class, args);
    }

    @Bean
    CommandLineRunner initAdmin(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.admin.name}") String adminName,
            @Value("${app.admin.email}") String adminEmail,
            @Value("${app.admin.password:}") String adminPassword
    ) {
        return args -> {
            if (!userRepository.existsByEmail(adminEmail)) {
                if (!StringUtils.hasText(adminPassword)) {
                    log.warn("No admin user exists for '{}' and ADMIN_DEFAULT_PASSWORD is not set; skipping bootstrap", adminEmail);
                    return;
                }
                User admin = new User();
                admin.setName(adminName);
                admin.setEmail(adminEmail);
                admin.setPassword(passwordEncoder.encode(adminPassword));
                admin.setRole(Role.ADMIN);

                userRepository.save(admin);
                log.info("Default admin user created for email '{}' with role {}", adminEmail, Role.ADMIN);
            } else {
                log.debug("Admin user '{}' already exists; skipping bootstrap", adminEmail);
            }
        };
    }
}
