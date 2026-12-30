# AssetFlow — Backend Project Summary

## 1. Overview
**AssetFlow Backend** (`assetflow-backend`) is a stateless **Spring Boot 4.1.0** REST API for managing IT hardware inventory, equipment categories, employee custodians, asset assignments/returns, and user access control.

- **Parent:** `spring-boot-starter-parent` **`4.1.0`** (upgraded from `3.3.1`)
- **Java:** Java `17` baseline (compiled and verified on **JDK `26.0.2`**)
- **Framework Stack:**
  - Spring Framework `7.0.8` (`spring-boot-starter-webmvc`)
  - Spring Security `7.1.0` (`spring-boot-starter-security`)
  - Hibernate ORM `7.4.1.Final` (`spring-boot-starter-data-jpa`)
  - Jakarta EE 11 (`Persistence 3.2.0`, `Servlet 6.1.0`, `Validation 3.1.1`)
  - Jackson 3 (`3.1.4`) + Jackson 2 (`2.21.8`) coexistence for `jjwt-jackson:0.12.5`
  - JJWT `0.12.5` (`jjwt-api`, `jjwt-impl`, `jjwt-jackson`)
  - PostgreSQL JDBC `42.7.11`
  - Lombok `1.18.46` (parent-managed; excluded from final JAR)
  - JUnit Jupiter `6.0.3` & Mockito `5.23.0`
- **Server Port:** `8081`

---

## 2. What We Built

### 2.1 Architecture
Layered Spring Boot architecture under `com.assetflow`:
- `config/` — `SecurityConfig`, `CorsConfig`
- `security/` — `JwtUtil`, `JwtAuthFilter`, `CustomUserDetailsService`
- `controller/` — `AuthController`, `UserController`, `AssetController`, `CategoryController`, `EmployeeController`, `AssignmentController`
- `service/` — `AssetService`, `AssignmentService`, `CategoryService`, `EmployeeService`
- `repository/` — `AssetRepository`, `AssignmentRepository`, `CategoryRepository`, `EmployeeRepository`, `UserRepository`
- `entity/` — `User`, `Category`, `Asset`, `Employee`, `Assignment`
- `dto/` — Immutable Java `record` DTOs (`LoginRequest`, `LoginResponse`, `AssetRequest`, `AssignAssetRequest`, `ReturnAssetRequest`, `CreateUserRequest`, `UserResponse`)
- `enums/` — `Role` (`ADMIN`, `IT_STAFF`, `EMPLOYEE`), `AssetStatus` (`AVAILABLE`, `ASSIGNED`, `UNDER_MAINTENANCE`, `EXPIRED`)
- `exception/` — `ResourceNotFoundException`, `GlobalExceptionHandler`

### 2.2 REST API & Role-Based Access Control (RBAC)

| Base Path | Methods | Access Rule | Notes |
|---|---|---|---|
| `/api/v1/auth/login` | `POST` | Public (`permitAll`) | BCrypt check + JWT issuance |
| `/api/v1/auth/me` | `GET` | Authenticated | Reads live user & role from DB |
| `/api/v1/users/**` | `GET`, `POST`, `DELETE` | `ADMIN` | Returns `UserResponse` (no password) |
| `/api/v1/categories/**` | `GET` | Authenticated | Read equipment categories |
| `/api/v1/categories/**` | `POST`, `PUT` | `ADMIN`, `IT_STAFF` | Create/update categories |
| `/api/v1/categories/**` | `DELETE` | `ADMIN` | Delete category |
| `/api/v1/assets/**` | `GET` | Authenticated | Includes `/status/{status}` & `/category/{categoryId}` |
| `/api/v1/assets/**` | `POST`, `PUT` | `ADMIN`, `IT_STAFF` | Create/update assets (guards active loans) |
| `/api/v1/assets/**` | `DELETE` | `ADMIN` | Delete asset |
| `/api/v1/employees/**` | `GET` | `ADMIN`, `IT_STAFF` | Read employee directory |
| `/api/v1/employees/**` | `POST`, `PUT`, `DELETE` | `ADMIN` | Manage employee records |
| `/api/v1/assignments/**` | `GET`, `POST`, `PUT`, `DELETE` | `ADMIN`, `IT_STAFF` | Includes `/active`, `/employee/{empId}`, `/{id}/return` |

### 2.3 Security & Data Integrity
- Stateless JWT authentication with `SessionCreationPolicy.STATELESS`.
- Explicit JSON `401 Unauthorized` (`AuthenticationEntryPoint`) and `403 Forbidden` (`AccessDeniedHandler`) responses.
- BCrypt password hashing and `@JsonIgnore` on `User.password` alongside `UserResponse`.
- Transactional checkout/return operations (`@Transactional` on writes, `@Transactional(readOnly = true)` on reads).
- Validation on all request DTOs via Jakarta Bean Validation (`@Valid`, `@NotBlank`, `@NotNull`, `@Email`, `@Size`).
- Environment-variable placeholders for `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `JWT_EXPIRATION`, `ADMIN_DEFAULT_NAME`, `ADMIN_DEFAULT_EMAIL`, and `ADMIN_DEFAULT_PASSWORD`.

### 2.4 Automated Test Suite (20 Tests)

| Test Class | Type | Tests | Coverage Focus |
|---|---|---|---|
| `AssetFlowWebMvcTest` | `@WebMvcTest` + `@MockitoBean` | 8 | JSON `401`, login JWT, `/auth/me` live DB role, RBAC `403`/`200`, hidden password, `400` validation `fieldErrors`, invalid enum `400`, Jackson 3 ISO-8601 `LocalDate` |
| `JwtUtilTest` | Unit (JUnit 6) | 4 | Valid token round-trip, tampered token, expired token, malformed/blank token |
| `AssignmentServiceTest` | Unit (Mockito 5) | 6 | Assign available, reject non-available, return active, reject double return, reject `returnDate < assignedDate`, missing assignment `404` |
| `AssetServiceTest` | Unit (Mockito 5) | 2 | Create with category, block status override during active assignment |

---

## 3. Problems We Solved

1. **Spring Boot 3 → 4 modularization:** Replaced deprecated `spring-boot-starter-web` with `spring-boot-starter-webmvc` and added modular test starters (`spring-boot-starter-webmvc-test`, `spring-boot-starter-data-jpa-test`, `spring-boot-starter-security-test`).
2. **Jackson 3 vs. JJWT Jackson 2 conflict:** Spring Boot `4.1.0` defaults to Jackson 3 (`tools.jackson.*`), while `jjwt-jackson:0.12.5` still requires Jackson 2 (`com.fasterxml.jackson.core.*`). Overriding `<jackson-2-bom.version>2.21.8</jackson-2-bom.version>` lets both run side-by-side cleanly.
3. **Deprecated JJWT `0.11` API & redundant parsing:** Migrated `JwtUtil` to JJWT `0.12.5` (`SecretKey`, `verifyWith()`, `parseSignedClaims()`, `StandardCharsets.UTF_8`, `Instant`) and added `parseClaims()` so `JwtAuthFilter` parses each token once per request instead of three times.
4. **Auth gaps (`403` instead of `401`, stale JWT roles):** Split `/api/v1/auth/login` (`permitAll`) from `/api/v1/auth/me` (`authenticated`), returned the live database role instead of the JWT claim, added explicit `DELETE /api/v1/assignments/**` RBAC, and wired JSON `401`/`403` exception handlers.
5. **Non-atomic assignment writes & invalid transitions:** Added `@Transactional` to `assignAsset()` and `returnAsset()` so asset status and assignment records update atomically, rejected `returnDate < assignedDate`, and prevented changing an asset's status away from `ASSIGNED` while an open assignment exists.
6. **Spring Data & Jackson bugs:** Fixed `AssignmentRepository.findAssetById(Long)` → `findByAssetId(Long)`, added `existsByAssetIdAndReturnDateIsNull(Long)`, and fixed `"hibernatelazyInitializer"` → `"hibernateLazyInitializer"` in `Assignment.java`.
7. **Lazy loading & N+1 query risk:** Disabled `spring.jpa.open-in-view`, removed the redundant explicit `PostgreSQLDialect` (auto-detected by Hibernate 7), and added `@EntityGraph` annotations on `AssetRepository` and `AssignmentRepository` read methods.
8. **Unvalidated inputs, leaky entities & typos:** Replaced raw `Map<String, Object>` and entity payloads with validated Java `record` DTOs, eliminated manual `user.setPassword(null)` mutation via `UserResponse`, and fixed typos (`userRespository`, `createUesr`, `"Connot"`).
9. **Generic `500` error responses:** Upgraded `GlobalExceptionHandler` to `@RestControllerAdvice` returning consistent JSON for `400` (validation `fieldErrors`, invalid enum/date, illegal state/argument), `403`, `404`, `409` (`DataIntegrityViolationException`), and `500`.
10. **Hardcoded secrets & password logging:** Replaced hardcoded credentials and `System.out.println` password dumps with environment-variable placeholders and SLF4J logging.
11. **Zero test coverage & JDK 26 Mockito hang:** Built a 20-test suite and solved Mockito inline-mock-maker hangs on JDK 26 by supplying `-javaagent:<byte-buddy-agent.jar>`.

---

## 4. What We Learned

- **Spring Boot 4 modular architecture:** Starters and test auto-configurations are split by technology; `@WebMvcTest` moved to `org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest`, and `@MockitoBean` replaces `@MockBean`.
- **Jackson 2 & 3 coexistence:** Core Jackson 3 classes live under `tools.jackson.*` while annotations (`@JsonIgnore`, `@JsonIgnoreProperties`) remain in `com.fasterxml.jackson.annotation.*`, making side-by-side compatibility with Jackson 2 libraries straightforward.
- **Hibernate 7 best practices:** Dialects are auto-detected from JDBC metadata, and combining `spring.jpa.open-in-view=false` with `@EntityGraph` avoids both `LazyInitializationException` and N+1 queries.
- **Stateless Spring Security 7 design:** Explicit JSON `401`/`403` handlers, least-privilege `permitAll` rules, live DB role lookup on `/me`, and DTO isolation prevent subtle auth and data-leakage bugs.
- **Server-side invariants:** Wrapping multi-table updates in `@Transactional`, validating input at boundaries with Java `record` DTOs, and guarding state transitions in services keeps the database consistent regardless of caller behavior.
- **Running Mockito on JDK 26:** Newer JDKs restrict dynamic agent self-attachment, so passing `-javaagent:<byte-buddy-agent.jar>` ensures reliable, fast test execution.

---

## 5. Verification

```powershell
$env:JAVA_HOME = "C:\Users\ATHARV\.jdks\openjdk-26.0.2"
$agent = "$env:USERPROFILE\.m2\repository\net\bytebuddy\byte-buddy-agent\1.18.10\byte-buddy-agent-1.18.10.jar"
.\.maven\apache-maven-3.9.6\bin\mvn.cmd -o -f assetflow-backend\pom.xml test "-DargLine=-javaagent:$agent"
```

```text
Tests run: 20, Failures: 0, Errors: 0, Skipped: 0
BUILD SUCCESS (Spring Boot v4.1.0, Java 26.0.2)
```

---

## 6. Recommended Next Steps
- Rotate the PostgreSQL password and remove local fallback defaults for `DB_PASSWORD`, `JWT_SECRET`, and `ADMIN_DEFAULT_PASSWORD` before deploying or pushing to a repository.
- Restrict `CorsConfig` `allowedOriginPatterns` to trusted origins in production.
- Add repository integration tests (`@DataJpaTest` with H2 or Testcontainers PostgreSQL) and guard against deleting the last `ADMIN` user.
