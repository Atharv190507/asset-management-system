# AssetFlow — Spring Boot 3.3.1 → 4.1.0 Migration Guide

This document details every dependency, configuration, code, security, and testing change performed to upgrade `assetflow-backend` from **Spring Boot 3.3.1** to **Spring Boot 4.1.0**.

---

## 1. Version Upgrade Matrix

| Component | Before (Boot 3.3.1) | After (Boot 4.1.0) | Notes |
|---|---|---|---|
| **Spring Boot** | `3.3.1` | **`4.1.0`** | Modularized auto-configuration & starters |
| **Spring Framework** | `6.1.x` | **`7.0.8`** | Native `@MockitoBean`, modern HTTP/validation |
| **Spring Security** | `6.3.x` | **`7.1.0`** | Explicit JSON `401`/`403` exception handlers |
| **Hibernate ORM** | `6.5.x` | **`7.4.1.Final`** | Auto-detected PostgreSQL dialect |
| **Jakarta Persistence** | `3.1` | **`3.2.0`** | Jakarta EE 11 baseline |
| **Jakarta Servlet** | `6.0` | **`6.1.0`** | Jakarta EE 11 baseline |
| **Jakarta Validation** | `3.0` | **`3.1.1`** | Bean Validation 3.1 |
| **Jackson (Primary)** | Jackson 2 (`2.17.x`) | **Jackson 3 (`3.1.4`)** | `tools.jackson.*` core; `com.fasterxml.jackson.annotation.*` kept for annotations |
| **Jackson 2 (Coexistence)** | — | **`2.21.8`** (`jackson-2-bom.version`) | Used exclusively by `jjwt-jackson:0.12.5` in its separate namespace |
| **JJWT** | `0.11.5` | **`0.12.5`** | Replaced deprecated `parserBuilder()` / `setSigningKey()` API |
| **Lombok** | `1.18.46` (overridden) | **`1.18.46`** (parent-managed) | Redundant `<lombok.version>` property removed |
| **PostgreSQL JDBC** | `42.7.3` | **`42.7.11`** | Parent-managed |
| **JUnit Jupiter** | `5.10.x` | **`6.0.3`** | Parent-managed via Boot 4 test starters |
| **Mockito** | `5.11.x` | **`5.23.0`** | Parent-managed; JDK 26 uses `-javaagent` for inline mock maker |
| **Java Baseline / Local JDK** | Java `17` | Java `17` baseline (compiled & tested on **JDK `26.0.2`**) | Boot 4 requires Java 17+ |

---

## 2. Build & Configuration Changes

### 2.1 `assetflow-backend/pom.xml`
1. **Parent upgrade:** `spring-boot-starter-parent` updated from `3.3.1` → `4.1.0`.
2. **Modular starter migration:**
   - Replaced deprecated `spring-boot-starter-web` → **`spring-boot-starter-webmvc`**.
   - Kept `spring-boot-starter-data-jpa`, `spring-boot-starter-validation`, `spring-boot-starter-security`, `postgresql` (`runtime`).
3. **Modular test starters (new in Spring Boot 4):**
   - Added `spring-boot-starter-webmvc-test` (provides `org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest`).
   - Added `spring-boot-starter-data-jpa-test`.
   - Added `spring-boot-starter-security-test`.
4. **JJWT `0.12.5` & Jackson 2 coexistence:**
   - Upgraded `jjwt-api`, `jjwt-impl`, and `jjwt-jackson` from `0.11.5` → `0.12.5` via `<jjwt.version>0.12.5</jjwt.version>`.
   - Overrode `<jackson-2-bom.version>2.21.8</jackson-2-bom.version>` (newer patch than Boot 4.1.0's `2.21.4`, already available in the local Maven cache). Jackson 2 (`com.fasterxml.jackson.core.*`) runs side-by-side with Jackson 3 (`tools.jackson.core.*`) without package conflicts.
5. **Removed optional `spring-boot-devtools`:**
   - Not cached for 4.1.0 and not required for runtime/builds. To re-enable IDE hot reload when online, add:
     ```xml
     <dependency>
         <groupId>org.springframework.boot</groupId>
         <artifactId>spring-boot-devtools</artifactId>
         <optional>true</optional>
     </dependency>
     ```
6. **Lombok packaging hygiene:**
   - Removed the redundant `<lombok.version>` property (now managed at `1.18.46` by Spring Boot `4.1.0`).
   - Configured `spring-boot-maven-plugin` to exclude `org.projectlombok:lombok` from the packaged executable JAR.

### 2.2 `src/main/resources/application.properties`
- **Removed redundant `spring.jpa.properties.hibernate.dialect`:** Hibernate 7 automatically detects `PostgreSQLDialect` from JDBC metadata.
- **Added `spring.jpa.open-in-view=false`:** Recommended in Spring Boot 4 / Hibernate 7 to prevent lazy-loading queries during JSON serialization. Paired with `@EntityGraph` annotations in `AssetRepository` and `AssignmentRepository` so no `LazyInitializationException` or N+1 query issues occur.
- **Externalized secrets & bootstrap config via environment variable placeholders:**
  - `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`
  - `JWT_SECRET`, `JWT_EXPIRATION`
  - `ADMIN_DEFAULT_NAME`, `ADMIN_DEFAULT_EMAIL`, `ADMIN_DEFAULT_PASSWORD`
  > **Security note:** Local development fallback values remain so the app still starts out of the box locally. Remove fallback defaults and rotate the database password and JWT secret before deploying or pushing to a public repository.

---

## 3. Source Code Changes (File-by-File)

### 3.1 Application Bootstrap & Config
| File | What Changed |
|---|---|
| `AssetFlowBackendApplication.java` | Replaced `System.out.println` with SLF4J (`@Slf4j`), externalized default admin credentials via `@Value("${app.admin.*}")`, and stopped logging the plaintext default password. |
| `CorsConfig.java` | Switched `.allowedOrigins("*")` → `.allowedOriginPatterns("*")` for Spring Framework 7 / Spring Security 7 compatibility (still restrict to explicit origins before production deployment). |
| `SecurityConfig.java` | Updated to `Customizer.withDefaults()` and `AbstractHttpConfigurer::disable`. Added explicit JSON `401 Unauthorized` (`authenticationEntryPoint`) and `403 Forbidden` (`accessDeniedHandler`) handlers so clients receive proper HTTP `401` instead of empty `403`. Split `/api/v1/auth/**` into `POST /api/v1/auth/login` (`permitAll`) and `GET /api/v1/auth/me` (`authenticated`). Added explicit `DELETE /api/v1/assignments/**` rule for `ADMIN`/`IT_STAFF`. |

### 3.2 Security & JWT (`0.11.5` → `0.12.5`)
| File | What Changed |
|---|---|
| `JwtUtil.java` | Migrated from deprecated JJWT 0.11 API (`Key`, `parserBuilder()`, `setSigningKey()`, `setSubject()`, `setIssuedAt()`, `setExpiration()`, `parseClaimsJws()`) to **JJWT 0.12 API** (`SecretKey`, `Jwts.builder().subject()...issuedAt()...expiration()...signWith(key)`, `Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload()`). Enforced `StandardCharsets.UTF_8` for key bytes and `java.time.Instant` for timestamps. Added `parseClaims(String)` and narrowed exception handling to `JwtException \| IllegalArgumentException`. |
| `JwtAuthFilter.java` | Parses the JWT once per request via `jwtUtil.parseClaims(token)` instead of three times. Guards against overwriting an existing `SecurityContext` authentication, attaches `WebAuthenticationDetailsSource().buildDetails(request)`, uses immutable `List.of(...)`, and logs invalid tokens cleanly at `DEBUG`. |

### 3.3 Exception Handling
| File | What Changed |
|---|---|
| `GlobalExceptionHandler.java` | Upgraded `@ControllerAdvice` → **`@RestControllerAdvice`**. Added handlers for `MethodArgumentNotValidException` (`400` with `error` summary + `fieldErrors` map), `HttpMessageNotReadableException` (`400` for bad JSON/enums/dates such as `RETIRED`), `MethodArgumentTypeMismatchException` (`400`), `IllegalArgumentException` / `IllegalStateException` (`400`), `DataIntegrityViolationException` (`409 Conflict`), and `AccessDeniedException` (`403 Forbidden`). |

### 3.4 DTOs (Java 17+ `record`s with Jakarta Validation)
| File | Status | Purpose |
|---|---|---|
| `LoginRequest.java` | Updated | Immutable `record` with `@NotBlank` + `@Email` |
| `LoginResponse.java` | Updated | Immutable `record` (preserves JSON keys: `token`, `name`, `email`, `role`) |
| `AssetRequest.java` | New | Extracted from inner class of `AssetController`; adds `@Size` constraints |
| `AssignAssetRequest.java` | New | Replaces raw `Map<String, Object>` in `AssignmentController` |
| `ReturnAssetRequest.java` | New | Replaces raw `Map<String, Object>` in `AssignmentController` |
| `CreateUserRequest.java` | New | Validates name, email, password (min 6 chars), and non-null `Role` |
| `UserResponse.java` | New | Prevents ever exposing `User` entity / password hash from `UserController` |

### 3.5 Entities & Repositories
| File | What Changed |
|---|---|
| `Assignment.java` | Fixed case typo `@JsonIgnoreProperties({"hibernatelazyInitializer", ...})` → `"hibernateLazyInitializer"`. Added `@NotNull` constraints on `asset`, `employee`, and `assignedDate`. Note: `@JsonIgnoreProperties` stays under `com.fasterxml.jackson.annotation` in Jackson 3. |
| `User.java` | Added `@JsonIgnore` on `password` as defense-in-depth alongside `UserResponse`. |
| `AssetRepository.java` | Added `@EntityGraph(attributePaths = "category")` on `findAll`, `findById`, `findByStatus`, and `findByCategoryId` so `spring.jpa.open-in-view=false` works with zero `LazyInitializationException` and no N+1 queries. |
| `AssignmentRepository.java` | Fixed Spring Data query bug `findAssetById(Long)` → `findByAssetId(Long)`. Added `existsByAssetIdAndReturnDateIsNull(Long)`. Added `@EntityGraph(attributePaths = {"asset", "asset.category", "employee"})` on read methods. |

### 3.6 Services
| File | What Changed |
|---|---|
| `AssetService.java` | Added `@Transactional(readOnly = true)` class-level and `@Transactional` on write methods. Added integrity guard preventing status changes away from `ASSIGNED` while an active assignment exists. |
| `AssignmentService.java` | Added `@Transactional` to make asset status updates and assignment persistence atomic. Fixed typo `"Connot"` → `"Cannot"`. Replaced generic `RuntimeException` with `IllegalStateException` / `IllegalArgumentException`. Validated `returnDate >= assignedDate`. Standardized on Lombok `@RequiredArgsConstructor`. |
| `CategoryService.java` | Added `@Transactional(readOnly = true)` class-level and `@Transactional` on write methods. |
| `EmployeeService.java` | Added `@Transactional(readOnly = true)` class-level and `@Transactional` on write methods. |

### 3.7 Controllers
| File | What Changed |
|---|---|
| `AuthController.java` | Added `@Valid` on `login()`. Updated `/me` to use verified Spring Security `Authentication` principal and return the **current database role** rather than the potentially stale JWT claim. |
| `UserController.java` | Fixed typos (`userRespository` → `userRepository`, `createUesr` → `createUser`). Replaced raw `User` input/output with `@Valid CreateUserRequest` and `UserResponse`. |
| `AssetController.java` | Uses extracted `AssetRequest` record, `Locale.ROOT` for status enum parsing, and `Map.of(...)`. |
| `AssignmentController.java` | Replaced raw `Map<String, Object>` parsing and inline `try/catch` blocks with `@Valid AssignAssetRequest` / `@Valid ReturnAssetRequest`, delegating errors to `GlobalExceptionHandler`. |
| `CategoryController.java` | Minor cleanup to use `ResponseEntity.status(...)` and `Map.of(...)`. |
| `EmployeeController.java` | Minor cleanup to use `ResponseEntity.status(...)` and `Map.of(...)`. |

---

## 4. Jackson 3 Compatibility Notes
- Spring Boot `4.1.0` defaults to **Jackson 3 (`3.1.4`)**:
  - Core packages moved to `tools.jackson.*`, while annotation packages (`@JsonIgnore`, `@JsonIgnoreProperties`) **remain in `com.fasterxml.jackson.annotation.*`**.
  - `LocalDate` continues to serialize as ISO-8601 strings (`"YYYY-MM-DD"`), verified by `AssetFlowWebMvcTest`.
  - Property ordering defaults to alphabetical (`MapperFeature.SORT_PROPERTIES_ALPHABETICALLY`), which does not affect JSON clients accessing fields by key name.
- `jjwt-jackson:0.12.5` still requires Jackson 2 (`com.fasterxml.jackson.core:jackson-databind`), managed cleanly alongside Jackson 3 via `<jackson-2-bom.version>2.21.8</jackson-2-bom.version>`.

---

## 5. New Spring Boot 4.1.0 Test Suite

Previously `src/test` was empty. Added **20 automated tests**:

| Test Class | Type | Tests | What It Verifies |
|---|---|---|---|
| `controller/AssetFlowWebMvcTest.java` | `@WebMvcTest` (`org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest`) + `@MockitoBean` | 8 | JSON `401` on unauthenticated calls, login JWT response, `/auth/me` returns live DB role, `EMPLOYEE` `403`/`200` RBAC rules, password omitted from `/users`, `400` validation `fieldErrors`, `400` on invalid enum `"RETIRED"`, ISO-8601 `LocalDate` serialization under Jackson 3 |
| `security/JwtUtilTest.java` | Unit (JUnit 6) | 4 | Token generation & claim extraction, tampered/expired/malformed token rejection |
| `service/AssignmentServiceTest.java` | Unit (Mockito 5) | 6 | Assign available asset, reject non-available, return asset, reject double return, reject `returnDate < assignedDate`, missing assignment `404` |
| `service/AssetServiceTest.java` | Unit (Mockito 5) | 2 | Create with category, prevent status override during active assignment |

### Verified Build & Test Command
On JDK 26 (where Mockito's inline mock maker requires an explicit `-javaagent`):
```powershell
$env:JAVA_HOME = "C:\Users\ATHARV\.jdks\openjdk-26.0.2"
$agent = "$env:USERPROFILE\.m2\repository\net\bytebuddy\byte-buddy-agent\1.18.10\byte-buddy-agent-1.18.10.jar"
.\.maven\apache-maven-3.9.6\bin\mvn.cmd -o -f assetflow-backend\pom.xml test "-DargLine=-javaagent:$agent"
```
**Result:**
```
Tests run: 20, Failures: 0, Errors: 0, Skipped: 0
BUILD SUCCESS (Spring Boot v4.1.0, Java 26.0.2)
```

---

## 6. Notes on Remaining Project Items
- **Stale `task.md`:** Still describes an older Thymeleaf/no-Lombok iteration and can be archived or updated.
- **Triple-nested folder path:** `Asset Management System/Asset Management System/Asset Management System/` and duplicated `.idea/` directories can be flattened when ready.
- **Secrets rotation:** Rotate the PostgreSQL password and configure strong `JWT_SECRET` and `ADMIN_DEFAULT_PASSWORD` environment variables before any deployment or Git push.
- **Frontend migration:** The static HTML/CSS/JS frontend (including the `RETIRED` → `EXPIRED` enum mismatch and XSS issues) is addressed separately in the React + Vite + React Bits frontend upgrade.
