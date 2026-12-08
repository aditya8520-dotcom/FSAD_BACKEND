# FitWell

FitWell is a Spring Boot REST API with a small responsive account portal served by the same application.

## Run locally

After configuring a database and enabling Spring Data JPA in `src/main/resources/application.properties`, start the backend from the project root:

```sh
bash ./mvnw spring-boot:run
```

Open [http://localhost:8080](http://localhost:8080) for the frontend. The frontend calls the API on the same origin.

## Frontend flows

- Create an account with `POST /api/auth/register`.
- Sign in with `POST /api/auth/login`, then submit a six-digit code to `POST /api/auth/verify-mfa`.
- Browse and remove users through `GET /api/users` and `DELETE /api/users/{id}`.

## Backend limitations

The current auth controller is a demo: registration does not persist users, login does not validate the password, and MFA verification does not validate the submitted code. The frontend labels these limitations in the relevant screens. User-directory endpoints also require a working database. The checked-in application properties disable datasource and JPA auto-configuration even though the controllers use JPA repositories, so the application context currently fails to start until persistence is configured. Configure real persistence and server-side authentication before using this application with real accounts.
