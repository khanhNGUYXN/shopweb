# Kenta Men Clothes - Project Setup & Installation Guide

**Kenta Men Clothes** is a full-stack menswear e-commerce platform built on a decoupled, multi-tier architecture featuring:
- **Backend:** Java 21, Spring Boot 3.4.3, Spring Security 6, JWT authentication, Spring Data JPA / Hibernate ORM, and JavaMailSender SMTP.
- **Frontend:** React 18/19, TypeScript, Axios, React Router v6, and Google Gemini 2.0 Flash AI Fashion Assistant integration.
- **Database:** MySQL 8 (via XAMPP / MariaDB), utilizing transactional BLOB storage for multi-angle product photography.

---

## 1. Prerequisites & System Requirements

Ensure the following runtimes and tools are installed on your machine before setup:

1. **XAMPP** (or standalone MySQL 8.0+):
   - Download: [https://www.apachefriends.org/](https://www.apachefriends.org/)
   - Provides **Apache** and **MySQL** (default port `3306`).
2. **Java Development Kit (JDK 21 LTS)**:
   - Download JDK 21 (e.g., Eclipse Temurin, Oracle JDK, or Amazon Corretto).
   - Verify installation: `java -version`
3. **Apache Maven** (or use the pre-packaged Maven Wrapper `mvnw` / `mvnw.cmd` inside the backend directory):
   - Verify installation: `mvn -version`
4. **Node.js (v18.x or v20.x LTS)** and **npm**:
   - Download: [https://nodejs.org/](https://nodejs.org/)
   - Verify installation: `node -v` and `npm -v`

---

## 2. Project Directory Structure

```text
shop_demo-main/
│
├── shop_app/               # Backend Source Code (Spring Boot 3, Java 21, Maven)
│   ├── src/main/           # Java Controllers, Services, Repositories, Entities
│   ├── src/main/resources/ # application.properties configuration
│   ├── pom.xml             # Maven dependencies descriptor
│   ├── mvnw / mvnw.cmd     # Maven wrapper scripts
│
├── client/
│   └── client/             # Frontend Source Code (React, TypeScript, CSS)
│       ├── src/            # TSX Components, Pages, Admin views, Services
│       ├── package.json    # npm dependencies descriptor
│       └── tsconfig.json   # TypeScript configuration
│
├── shop_app_demo.sql       # MySQL database backup dump with initial mock data
├── main.tex                # Academic capstone thesis report (LaTeX)
└── README.md               # This project documentation
```

---

## 3. Step-by-Step Installation Guide

### Step 1: Database Setup (MySQL via XAMPP)

1. Open the **XAMPP Control Panel** and click **Start** for both services:
   - **Apache**
   - **MySQL**
2. Open your web browser and navigate to phpMyAdmin:
   - URL: [http://localhost/phpmyadmin](http://localhost/phpmyadmin)
3. Select the **Databases** tab:
   - Database name: `shop_app_demo`
   - Collation: `utf8mb4_unicode_ci` (or default) -> Click **Create**.
4. Select the newly created `shop_app_demo` database, then go to the **Import** tab:
   - Choose the `shop_app_demo.sql` file located at the root of the project.
   - Click **Import** (or **Go**) at the bottom to load the schema, sample menswear products, BLOB images, and default accounts.

> **CLI Alternative (Command Line):**
> ```bash
> mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS shop_app_demo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
> mysql -u root -p shop_app_demo < shop_app_demo.sql
> ```

---

### Step 2: Backend Dependencies & Execution (Spring Boot)

1. Open a terminal or PowerShell prompt and navigate to the backend folder:
   ```bash
   cd shop_app
   ```

2. Review the database credentials in `src/main/resources/application.properties`:
   ```properties
   server.port=8080
   spring.datasource.url=jdbc:mysql://localhost:3306/shop_app_demo
   spring.datasource.username=root
   spring.datasource.password=
   ```
   *(If your MySQL / XAMPP setup uses a password, enter it in `spring.datasource.password`)*.

3. Install dependencies and compile the project using Maven:
   - **On Windows:**
     ```powershell
     .\mvnw.cmd clean install -DskipTests
     ```
   - **On macOS / Linux:**
     ```bash
     chmod +x mvnw
     ./mvnw clean install -DskipTests
     ```
   *(Or run `mvn clean install -DskipTests` if Maven is installed globally)*.

4. Start the Backend server:
   - **Via CLI:**
     ```powershell
     # Windows:
     .\mvnw.cmd spring-boot:run
     # macOS / Linux:
     ./mvnw spring-boot:run
     ```
   - **Via IDE:** Open the `shop_app` directory in IntelliJ IDEA, Eclipse, or VS Code, and run `ShopAppApplication.java`.

   > [!TIP]
   > If the server fails with `Port 8080 was already in use`, kill the blocking task:
   > - **PowerShell:** `Stop-Process -Id (Get-NetTCPConnection -LocalPort 8080).OwningProcess -Force`
   > - **CMD:** `netstat -ano | findstr :8080` then `taskkill /PID <PID> /F`

5. Once running, the RESTful API will be accessible at:
   - Base URL: `http://localhost:8080`
   - Quick health check: [http://localhost:8080/categories/all](http://localhost:8080/categories/all) (returns category JSON data).

---

### Step 3: Frontend Dependencies & Execution (React + TypeScript)

1. Open a new terminal window and navigate to the frontend directory:
   ```bash
   cd client/client
   ```

2. Install npm dependencies:
   ```bash
   npm install
   ```
   *(If peer dependency version warnings occur, run: `npm install --legacy-peer-deps`)*.

3. **Configure Google Gemini AI Assistant (Optional):**
   - Open `src/components/ChatbotAssistant.tsx`
   - Locate line 19: `const apiKey = '';`
   - Insert your Google Gemini API Key to enable conversational fashion and sizing advice:
     ```typescript
     const apiKey = 'YOUR_GEMINI_API_KEY_HERE';
     ```

4. Launch the frontend development server:
   ```bash
   npm start
   ```

5. The storefront will automatically open in your default browser at:
   - Customer UI: [http://localhost:3000](http://localhost:3000)

---

## 4. Default Demo Accounts & RBAC Roles

The `shop_app_demo.sql` database dump includes predefined accounts configured with Role-Based Access Control (RBAC):

| Username | Role | Permissions & Functional Scope |
| :--- | :--- | :--- |
| `khanhnguyxn` | `ROLE_ADMIN` | Full CMS portal administrative access: product CRUD, category updates, order fulfillment transitions, and user management. |
| `khanh` | `ROLE_USER` | Storefront shopper: product catalog browsing, cart management, checkout with COD, self-cancellation of pending orders, and Gemini styling chatbot. |

> **Notes:**
> - You can register new user accounts anytime at [http://localhost:3000/register](http://localhost:3000/register).
> - Access the CMS Admin Dashboard at [http://localhost:3000/admin](http://localhost:3000/admin) (requires authentication with `ROLE_ADMIN` or `ROLE_EMPLOYEE`).

---

## 5. Service Port Mapping

- **Frontend (React SPA):** `http://localhost:3000`
- **Backend (Spring Boot API):** `http://localhost:8080`
- **Database (MySQL):** `localhost:3306`
- **Database Management (phpMyAdmin):** `http://localhost/phpmyadmin`

---

## 6. Troubleshooting

1. **MySQL fails to start in XAMPP (Port 3306 in use):**
   - Cause: Another MySQL or MariaDB instance is already bound to port 3306.
   - Solution: Open `services.msc` on Windows, locate and stop the existing `MySQL` service, then click **Start** in XAMPP.

2. **Database authentication failure (`Access denied for user 'root'@'localhost'`):**
   - Check `shop_app/src/main/resources/application.properties` and verify that `spring.datasource.password` matches your local MySQL root password (leave empty by default on fresh XAMPP installations).

3. **Java Version Incompatibility:**
   - Verify that your environment uses JDK 21 LTS (`java -version`).
   - If multiple Java versions are present, configure your `JAVA_HOME` environment variable to point to your JDK 21 installation directory.

4. **npm installation issues / peer dependency conflicts:**
   - Clear npm cache: `npm cache clean --force`
   - Install with the legacy flag: `npm install --legacy-peer-deps`

5. **Product images not displaying:**
   - Product imagery is stored directly as binary data (`BLOB`) in the database. Ensure the Spring Boot backend is running on port `8080` so that image streaming endpoints (`/api/v1/images/download/{id}`) can serve image bytes to the frontend.

6. **Backend fails to start (`Port 8080 was already in use`):**
   - **Cause:** Another process or a previously stopped Spring Boot instance is still bound to port `8080`.
   - **Solution for Windows:**
     - **Option 1 (PowerShell - 1-liner):**
       ```powershell
       Stop-Process -Id (Get-NetTCPConnection -LocalPort 8080).OwningProcess -Force
       ```
     - **Option 2 (Command Prompt / CMD):**
       1. Identify the Process ID (PID) listening on port 8080:
          ```cmd
          netstat -ano | findstr :8080
          ```
          *(Check the last column in the output for the PID number, e.g. `12345`)*
       2. Kill the task by PID:
          ```cmd
          taskkill /PID <PID> /F
          ```
   - **Solution for macOS / Linux:**
     ```bash
     kill -9 $(lsof -t -i:8080)
     ```
