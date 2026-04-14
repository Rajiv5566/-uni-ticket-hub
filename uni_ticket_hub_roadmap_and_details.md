# Uni-Ticket-Hub: "Campuseyes"
## Comprehensive Platform Details & Roadmap

### 1. Executive Summary
**Campuseyes (Uni-Ticket-Hub)** is an integrated multi-platform application (Web & Mobile) designed to streamline the process of reporting, managing, and resolving university-related issues. The system empowers students to report incidents with rich media evidence while providing university authorities with a central dashboard to monitor, verify, and resolve these tickets efficiently.

### 2. Core Operational Workflow
The system utilizes a structured, transparent process for handling issues:
1. **Authentication & Profile Setup:** Users authenticate and identify their role as either a **Student** or an **Authority**.
2. **Issue Reporting (Students):** Students use the web or mobile app to **Raise a Ticket**. They provide a Title, Description, and select a Category (e.g., Maintenance, IT Services, Academic, Hostel, Cleaning). They can optionally attach rich media evidence (Photos/Videos).
3. **Global Triage (Authorities):** University authorities access the *Admin Overview* and *Global Tickets* dashboard. They can filter open tickets and inspect the attached photo/video evidence.
4. **Resolution Tracking:** Authorities update the ticket status (`Open` → `In Progress` → `Resolved`). Students see these status changes reflected live on their personal dashboard.

### 3. Application Architecture & Technology Stack
- **Frontend (Web):** React.js initialized via Vite. Contains role-based routing and a glass-morphic UI design matching modern aesthetics.
- **Frontend (Mobile):** React Native powered by Expo (indicated by the `mobile/app/(tabs)` structure), providing on-the-go reporting for students.
- **Backend/Database:** **Convex** serves as the real-time backend, handling data persistence, serverless functions, authentication, and file storage for attachments.
- **Authentication:** Convex Auth integrated for secure, role-based access.

### 4. Details on Platform Components
#### A. Security and Roles
- **Student Profile:** Restricted to creating tickets and viewing personal ticket history.
- **Authority Profile:** Granted global visibility. Can view all tickets, assess media attachments, and alter ticket states.

#### B. The Web Experience
- **Dashboard:** Provides at-a-glance analytics. Shows "Pending Review," "In Progress," and "Resolved" tallies.
- **Ticket Management:** A tabular interface equipped with status filters and a modal viewer for high-resolution video and photo inspections.

#### C. The Mobile Experience
- Optimized for quick data entry. Uses native device capabilities (camera/gallery) to log incidents faster right from the incident location (e.g., broken projector, plumbing issue).

### 5. Future Roadmap & Enhancements
The foundation is built for rapid expansion. The following items constitute the platform's strategic roadmap:

#### Phase 1: Operational Refinement (Q2)
- **Push Notifications:** Alerting students immediately when an authority updates their ticket.
- **Location Tagging:** Allowing students to attach precise Geo-coordinates to maintenance tickets.
- **Comments/Chat:** Adding a messaging thread directly to a ticket for back-and-forth clarification between students and authorities.

#### Phase 2: Analytics & Automation (Q3)
- **Automated Routing:** Automatically assigning tickets to specific authorities based on the *Category* (e.g., "IT Services" goes strictly to the IT department).
- **Service Level Agreements (SLAs):** Highlighting tickets that remain unresolved beyond an acceptable timezone.
- **Reporting Generator:** Allow authorities to export monthly resolution metrics to Excel/CSV.

#### Phase 3: Ecosystem Integrations (Q4)
- **Single Sign-On (SSO):** Integration with the university's official student portal.
- **Anonymous Reporting System:** A distinct pipeline for sensitive issues where the user's identity is cryptographically masked.

***
*Document generated to outline the current structural and functional scope of the Campuseyes platform and its progressive vision.*
