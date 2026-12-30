package com.assetflow.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
@Slf4j
public class DatabaseConstraintsRunner implements CommandLineRunner {

    private final JdbcTemplate jdbcTemplate;

    public DatabaseConstraintsRunner(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(String... args) {
        try {
            jdbcTemplate.execute("UPDATE assets SET status = 'EXPIRED' WHERE status = 'RETIRED'");
            jdbcTemplate.execute("ALTER TABLE assets DROP CONSTRAINT IF EXISTS assets_status_check");
            jdbcTemplate.execute(
                    "ALTER TABLE assets ADD CONSTRAINT assets_status_check "
                            + "CHECK (status IN ('AVAILABLE', 'ASSIGNED', 'UNDER_MAINTENANCE', 'EXPIRED'))"
            );
            jdbcTemplate.execute(
                    "CREATE UNIQUE INDEX IF NOT EXISTS uq_one_open_maintenance_per_asset "
                            + "ON maintenance_requests (asset_id) WHERE status IN ('OPEN', 'IN_PROGRESS')"
            );
            log.info("Database constraints and partial unique index verified");
        } catch (Exception ex) {
            log.warn("Could not apply database constraint bootstrap: {}", ex.getMessage());
        }
    }
}
