package com.assetflow.security;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

class JwtUtilTest {

    private JwtUtil jwtUtil;

    @BeforeEach
    void setUp() {
        jwtUtil = new JwtUtil();
        ReflectionTestUtils.setField(jwtUtil, "secret", "test-secret-key-for-assetflow-boot4-unit-tests-2026");
        ReflectionTestUtils.setField(jwtUtil, "expiration", 60_000L);
    }

    @Test
    void generatesAndParsesValidToken() {
        String token = jwtUtil.generateToken("admin@company.com", "ADMIN");

        assertThat(jwtUtil.isTokenValid(token)).isTrue();
        assertThat(jwtUtil.extractEmail(token)).isEqualTo("admin@company.com");
        assertThat(jwtUtil.extractRole(token)).isEqualTo("ADMIN");
    }

    @Test
    void rejectsTamperedToken() {
        String token = jwtUtil.generateToken("admin@company.com", "ADMIN");
        String tampered = token.substring(0, token.length() - 2) + "xx";

        assertThat(jwtUtil.isTokenValid(tampered)).isFalse();
    }

    @Test
    void rejectsExpiredToken() {
        ReflectionTestUtils.setField(jwtUtil, "expiration", -1_000L);
        String expired = jwtUtil.generateToken("admin@company.com", "ADMIN");

        assertThat(jwtUtil.isTokenValid(expired)).isFalse();
    }

    @Test
    void rejectsMalformedOrBlankToken() {
        assertThat(jwtUtil.isTokenValid("not-a-jwt")).isFalse();
        assertThat(jwtUtil.isTokenValid("")).isFalse();
        assertThat(jwtUtil.isTokenValid(null)).isFalse();
    }
}
