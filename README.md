# Hospital Management System (HMS)

A comprehensive digital solution for modern healthcare facilities, designed to streamline clinical workflows, administrative management, and patient care.

## 🏥 Project Overview

This system provides a full-stack integrated environment for:
*   **Admin Management:** Ward & Room configuration, Staff Duty Scheduling, and Reporting.
*   **Nurse Portal:** Patient vital monitoring, shift-based assignments, and clinical notes.
*   **Doctor Portal:** Appointment management and prescription handling.
*   **Receptionist & Laboratory:** Patient registration and diagnostic test tracking.

## 🚀 Architecture

The project is divided into two main modules:

### 1. Backend (`/Backend`)
*   **Framework:** Spring Boot (Java)
*   **Persistence:** JPA / Hibernate
*   **Database:** SQLite / MySQL (configurable)
*   **Security:** JWT-based authentication

### 2. Frontend (`/Frontend`)
*   **Framework:** React 19 + Vite
*   **Styling:** Vanilla CSS + TailwindCSS
*   **Icons:** Lucide-React
*   **State Management:** React Hooks

## 🛠️ Getting Started

### Prerequisites
*   Java JDK 17+
*   Node.js 18+
*   Maven

### Running the Backend
1. Navigate to `/Backend`
2. Run `./mvnw spring-boot:run`

### Running the Frontend
1. Navigate to `/Frontend`
2. Run `npm install`
3. Run `npm run dev`

## 📂 Project Structure

*   `Backend/`: Core API and business logic.
*   `Frontend/`: User interface and client-side logic.
*   `Documentation/`: Technical analysis, gap reports, and testing guides.
*   `Scripts/`: Utility maintenance and database diagnostic scripts.

---
*Developed with focus on Clean Code, Maintainability, and Premium Aesthetics.*
