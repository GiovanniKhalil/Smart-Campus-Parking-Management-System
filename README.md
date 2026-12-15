# Smart Campus Parking Management System (SCPMS) — Phase 3 Code Prototype

An Object-Oriented **Model-View-Controller (MVC)** TypeScript & React application implementing the **Smart Campus Parking Management System (SCPMS)** from Phase 1 Requirements (`FR1`–`FR16`, `BR1`–`BR8`) and Phase 2 Analysis & Modeling (Section 10 Acceptance Tests `AT-01`–`AT-27`, Section 11 Class Diagram Figure 11.1, Section 12 Sequence Diagrams Figures 12.1–12.5, and Section 14 State Machine Diagrams Figures 14.1–14.3).

---

## 1. Project Overview & MVC Architecture

SCPMS digitizes campus vehicle registration, parking permit lifecycle management, real-time parking zone occupancy monitoring, 24-hour visitor permit issuance, ANPR gate entry/exit control, parking violation & fixed-fine enforcement, online fine payment simulation, role-based access control (RBAC), and analytical reporting across seven university roles.

The codebase enforces strict **MVC** separation of concerns:

| Layer | Directory | Responsibility | Key Files |
| :--- | :--- | :--- | :--- |
| **Model** | `src/models/` | Pure OOP TypeScript domain entities matching all **22 classes** from Figure 11.1, state transitions, and business rule invariants (`BR1`–`BR5`). | `User.ts`, `CampusMember.ts`, `Student.ts`, `FacultyMember.ts`, `UniversityStaff.ts`, `ParkingAdministrator.ts`, `SecurityOfficer.ts`, `SystemAdministrator.ts`, `UniversityManagement.ts`, `Role.ts`, `Vehicle.ts`, `PermitRequest.ts`, `ParkingPermit.ts`, `VisitorPermit.ts`, `ParkingZone.ts`, `ParkingSpace.ts`, `Gate.ts`, `AccessLog.ts`, `Visitor.ts`, `Violation.ts`, `Fine.ts`, `Report.ts`, `types.ts` |
| **Interfaces** | `src/interfaces/` | SOLID repository & external service contracts decoupling controllers from storage and hardware/gateway implementations. | `IUserRepository.ts`, `IVehicleRepository.ts`, `IPermitRequestRepository.ts`, `IPermitRepository.ts`, `IParkingZoneRepository.ts`, `IViolationRepository.ts`, `IAccessLogRepository.ts`, `IVisitorRepository.ts`, `IReportRepository.ts`, `INotificationService.ts`, `IPaymentGateway.ts`, `IGateControllerService.ts`, `IOccupancySensorService.ts` |
| **Controller** | `src/controllers/` | Application orchestration & business rule enforcement (`UC01`–`UC25`). Controllers depend only on `src/interfaces/` and `src/models/`, returning typed `ControllerResult<T>` envelopes. | `AuthController.ts`, `VehicleAndPermitController.ts`, `ZoneAndOccupancyController.ts`, `VisitorAndGateController.ts`, `ViolationAndReportController.ts`, `types.ts` |
| **View** | `src/views/` & `src/App.tsx` | Role-based React + Tailwind CSS UI dashboards. Views interact strictly through Controllers (`context.controllers.*`) and never bypass controller validation. | `LoginView.tsx`, `CampusMemberView.tsx`, `ParkingAdminView.tsx`, `SecurityOfficerView.tsx`, `SystemAdminView.tsx`, `ManagementView.tsx`, `components/AppHeader.tsx`, `components/FeedbackBanner.tsx` |
| **Data & DI** | `src/data/` | JSON/`localStorage` persistence (`scpms_database_v1` with in-memory Node fallback), seed dataset, concrete repositories/services, and DI composition root (`createScpmsContext`). | `ScpmsDatabase.ts`, `seedData.ts`, `UserRepository.ts`, `VehicleRepository.ts`, `PermitRequestRepository.ts`, `PermitRepository.ts`, `ParkingZoneRepository.ts`, `ViolationRepository.ts`, `AccessLogRepository.ts`, `VisitorRepository.ts`, `ReportRepository.ts`, `NotificationService.ts`, `PaymentGatewayService.ts`, `GateControllerService.ts`, `OccupancySensorService.ts`, `index.ts` |
| **Tests** | `src/tests/` | Automated Vitest unit and acceptance test suite verifying core Phase 2 Acceptance Tests and Business Rules. | `scpms.test.ts`, `index.ts` |

---

## 2. OOP Principles Mapping

| OOP Principle | Implementation in SCPMS | Exact Classes & File Paths |
| :--- | :--- | :--- |
| **Abstraction** | Abstract base classes define shared state and abstract contracts that cannot be instantiated directly (`User.getUserCategory()`). Interface contracts in `src/interfaces/` abstract persistence, payment, gate hardware, sensors, and notifications. | `abstract class User` (`src/models/User.ts`), `abstract class CampusMember` (`src/models/CampusMember.ts`), `src/interfaces/*.ts` |
| **Encapsulation** | Domain fields are `private` or `protected` and mutated strictly via controlled getters, setters, and invariant-enforcing domain methods (e.g., `CampusMember.MAX_VEHICLES = 2`, `Fine.calculateAmount()`, `Violation.confirm()`/`cancel()`, `PermitRequest.reject()`). | All 22 classes in `src/models/*.ts` (e.g., `CampusMember.ts`, `ParkingZone.ts`, `Violation.ts`, `Fine.ts`, `PermitRequest.ts`) |
| **Inheritance** | **Hierarchy 1 (Actors):** `User` -> `CampusMember` (`Student`, `FacultyMember`, `UniversityStaff`), `ParkingAdministrator`, `SecurityOfficer`, `SystemAdministrator`, `UniversityManagement`. **Hierarchy 2 (Permits):** `ParkingPermit` -> `VisitorPermit`. | `src/models/User.ts`, `src/models/CampusMember.ts`, `src/models/Student.ts`, `src/models/FacultyMember.ts`, `src/models/UniversityStaff.ts`, `src/models/ParkingAdministrator.ts`, `src/models/SecurityOfficer.ts`, `src/models/SystemAdministrator.ts`, `src/models/UniversityManagement.ts`, `src/models/ParkingPermit.ts`, `src/models/VisitorPermit.ts` |
| **Polymorphism** | `VisitorPermit` overrides `ParkingPermit.calculateExpiry()` (24 hours per `BR4` vs. 4-month semester / 12-month annual per `BR3`) and `ParkingPermit.isValid()` (`Active` or `InsideCampus` within 24h window). `VisitorAndGateController.evaluatePlateAuthorization()` evaluates any `ParkingPermit` polymorphically via `permit.isValid()`. Each concrete `User` subclass overrides `getUserCategory()`. | `src/models/ParkingPermit.ts`, `src/models/VisitorPermit.ts`, `src/models/User.ts`, `src/controllers/VisitorAndGateController.ts` |

---

## 3. Refined Design — SOLID Principles Applied Over Phase 2

1. **Single Responsibility Principle (SRP):**
   - Domain rules, enumerations, and `BUSINESS_RULES` constants live in `src/models/types.ts`, keeping entity classes focused on state invariants.
   - Phase 2's broad application logic is split into five cohesive controllers (`AuthController`, `VehicleAndPermitController`, `ZoneAndOccupancyController`, `VisitorAndGateController`, `ViolationAndReportController`), while `ScpmsDatabase` isolates serialization/persistence from domain models.
2. **Open/Closed Principle (OCP):**
   - Adding a new `User` role or `ParkingPermit` subtype (e.g., an event permit) extends `User` or `ParkingPermit` without rewriting authentication or `VisitorAndGateController` validation logic.
   - `ReportSummaryMetrics` and `ParkingZone` composition support additional zone types or report formats (`PDF`, `CSV`, `JSON`, `TXT`) without modifying core controllers.
3. **Liskov Substitution Principle (LSP):**
   - Any `Student`, `FacultyMember`, or `UniversityStaff` substitutes cleanly where `CampusMember` or `User` is expected (`App.tsx`, `AuthController`).
   - Any `VisitorPermit` substitutes seamlessly for `ParkingPermit` in repositories and `permit.isValid()` gate authorization calls without violating expectations.
4. **Interface Segregation Principle (ISP):**
   - Rather than one monolithic persistence/service interface, `src/interfaces/` defines 13 focused interfaces (`IPermitRepository`, `IViolationRepository`, `IPaymentGateway`, `IGateControllerService`, `IOccupancySensorService`, `INotificationService`, etc.) so each controller imports only the capabilities it uses.
5. **Dependency Inversion Principle (DIP):**
   - High-level controllers depend exclusively on `src/interfaces/*` abstractions injected through `createScpmsContext()` in `src/data/index.ts`. Swapping `localStorage` repositories or simulated hardware/payment services for a REST API or real IoT/ANPR integration requires zero changes to `src/controllers/`.

---

## 4. Requirements, Business Rules & Acceptance Tests Traceability Matrix

| ID / Rule | Description | Implementing Modules (Model / Controller / View) | Automated Test (`src/tests/scpms.test.ts`) |
| :--- | :--- | :--- | :--- |
| **FR1, BR8, UC01–UC04** | Account registration against university directory, login authentication, staff provisioning, RBAC role assignment | `User`, `Role`, `SystemAdministrator`, `AuthController`, `LoginView`, `SystemAdminView` | Covered in RBAC & login flows across all suites + `AT-25` |
| **FR2, BR1, A6, UC05** | Register up to **2 vehicles** per `CampusMember`; globally unique license plates | `CampusMember.registerVehicle()`, `CampusMember.removeVehicle()`, `Vehicle.validatePlate()`, `VehicleAndPermitController.registerVehicle()`, `CampusMemberView` | `AT-05: CampusMember Max 2 Vehicles Rule (BR1) & Unique Plate (A6)` |
| **FR3–FR5, BR2, BR3, UC07–UC13** | Submit permit requests, approve (Student/Staff = 4-month Semester; Faculty = 12-month Annual), reject with mandatory reason, renew/revoke | `PermitRequest`, `ParkingPermit`, `ParkingAdministrator`, `VehicleAndPermitController`, `CampusMemberView`, `ParkingAdminView` | `AT-09 / AT-10: Permit Approval & Duration Validity (BR3)` & `AT-10 / AT-09: Permit Rejection Requires Reason (BR2)` |
| **FR6, FR7, FR16, UC14–UC16** | Live zone availability, capacity management, sensor occupancy updates, automatic `Full` status (`available === 0`), invalid sensor logging | `ParkingZone`, `ParkingSpace`, `OccupancySensorService`, `ZoneAndOccupancyController`, `ParkingAdminView`, `CampusMemberView` | `AT-15: Zone Capacity, Sensor Occupancy & Full Status (FR6 / FR7 / FR16)` *(Phase 2 PDF `AT-12`–`AT-14`, `AT-26`)* |
| **FR8, BR4, UC17** | Issue 24-hour temporary `VisitorPermit` linked to one plate; reject duplicate active visitor permits for same plate | `Visitor`, `VisitorPermit`, `SecurityOfficer`, `UniversityStaff`, `VisitorAndGateController`, `SecurityOfficerView`, `CampusMemberView` | `AT-18 & AT-19: Visitor 24h Permit, Polymorphism & ANPR Gate Entry (BR4 / BR7)` *(Phase 2 PDF `AT-15`, `AT-16`)* |
| **FR9, FR10, BR7, UC18–UC20** | Vehicle authorization check, ANPR gate entry/exit control, zone matching (`BR7`), `InsideCampus` transition, `AccessLog` & Security alerts | `Gate`, `AccessLog`, `ParkingPermit`, `VisitorPermit`, `GateControllerService`, `VisitorAndGateController`, `SecurityOfficerView` | `AT-18 & AT-19: Visitor 24h Permit, Polymorphism & ANPR Gate Entry (BR4 / BR7)` |
| **FR11, FR12, BR5, BR6, UC21–UC23** | Record violations, confirm to create fixed BR5 `Fine` (`No Permit` = 200 EGP, `Wrong Zone` = 100 EGP, `Blocking Road` = 300 EGP), cancel with reason, pay via `IPaymentGateway` | `Violation`, `Fine`, `PaymentGatewayService`, `ViolationAndReportController`, `SecurityOfficerView`, `ParkingAdminView`, `CampusMemberView` | `AT-21 & AT-22: Violation Confirmation, Fixed BR5 Fines & Fine Payment` *(incl. `AT-27` payment)* |
| **FR13, UC06** | Search registered vehicles / visitor plates and view permit validity | `VehicleAndPermitController.searchVehicleByPlate()`, `SecurityOfficerView`, `ParkingAdminView` | Used via `VehicleRepository` & `PermitRepository` across suites |
| **FR14, UC24** | Generate & export Occupancy, Permits, and Violations summary reports (`CSV`, `TXT`, `JSON`, `PDF`) | `Report`, `UniversityManagement`, `ViolationAndReportController.generateSummaryReport()`, `ManagementView`, `ParkingAdminView` | Verified via `tsc --noEmit` & report generation flow |
| **FR15, BR8, UC25** | Strict RBAC permission enforcement & unauthorized attempt auditing | `User.hasPermission()`, `AuthController.checkRolePermission()`, all controllers | `AT-25 & Persistence: RBAC Enforcement & JSON Export/Import` |

---

## 5. How to Run & Test

### Prerequisites
- Node.js 20+ (tested on Node 22) and `npm`

### Commands
```bash
# 1. Install dependencies
npm install

# 2. Start the development server (http://localhost:3000)
npm run dev

# 3. Run the automated Vitest acceptance test suite
npm test

# 4. TypeScript type-check
npm run lint

# 5. Production build
npm run build
```

### Pre-Loaded Demo Login Credentials
All demo accounts use password **`123`** (or click any 1-click button in the **Quick Demo Login** bar on the login screen):

| Role | University ID | Password | Name | Pre-Loaded Seed Highlights |
| :--- | :--- | :--- | :--- | :--- |
| **Student** | `20256004` | `123` | Ziad Ashraf | 1 vehicle (`CAI-4821`), active Semester permit `PRM-1001` (`Zone A`), recorded violation `VIO-1` |
| **Faculty Member** | `1001` | `123` | Dr. Lamia | 1 vehicle (`CAI-9012`), pending permit request `REQ-1002` (`Zone B`) |
| **University Staff** | `3001` | `123` | Ahmed Staff | 1 vehicle (`GIZ-3310`), active Annual permit `PRM-1002` (`Zone B`), unpaid fine `FINE-VIO-2` (200 EGP) |
| **Parking Administrator** | `admin1` | `123` | Tarek El-Masry | Reviews `REQ-1002`, confirms/cancels `VIO-1`, manages zones `Zone A` / `Zone B` / `Zone V` |
| **Security Officer** | `sec1` | `123` | Khaled Mansour | Issues 24h visitor permits (`VPRM-1001` for `MNU-7744`), simulates ANPR gates, records violations |
| **System Administrator** | `sysadmin` | `123` | Nourhan Adel | Creates staff accounts, assigns RBAC roles, activates/deactivates accounts, views audit logs |
| **University Management** | `mgmt1` | `123` | Prof. Sherif Kamel | Generates and exports Occupancy, Permits, and Violations analytics reports |
