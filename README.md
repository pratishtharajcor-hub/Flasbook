# FlashBook – Full-Stack Ticket Booking System

FlashBook is a full-stack event ticket booking application that allows users to browse shows, view seat availability, select seats, book tickets, and manage their booking history.

The project focuses on backend development, relational database design, user authentication, and preventing duplicate seat bookings.

## Key Features

- **User Registration and Login:** Secure user authentication using bcrypt password hashing and JSON Web Tokens (JWT).
- **Show Listings:** Browse available events, venues, show timings, and ticket prices.
- **Interactive Seat Selection:** View seat availability and select seats for a show.
- **Booking Management:** Book multiple seats in a single transaction.
- **My Bookings:** View booking history associated with the logged-in account.
- **User Data Isolation:** Users can access only their own booking records.
- **Duplicate Booking Prevention:** PostgreSQL row-level locking helps prevent multiple users from booking the same seat.
- **Error Handling:** Handles invalid booking requests, unavailable seats, and unexpected server errors.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, CSS, Vite |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Authentication | JWT, bcryptjs |
| Database Connectivity | node-postgres (`pg`) |
| Development Tools | VS Code, pgAdmin, Git |

## System Architecture

The application follows a three-layer architecture:

1. **Frontend:** React provides the user interface for authentication, browsing shows, selecting seats, and viewing bookings.
2. **Backend:** Express.js provides REST APIs, validates requests, authenticates users, and processes bookings.
3. **Database:** PostgreSQL stores user accounts, events, venues, shows, seats, and booking information.

## Database Design

The database uses relational tables to manage the booking workflow.

Key tables:

- `users` – Stores user account details and password hashes.
- `events` – Stores event information.
- `venues` – Stores venue details.
- `shows` – Connects events with venues, timings, and ticket prices.
- `seats` – Stores seat information.
- `show_seats` – Maintains seat availability for individual shows.
- `bookings` – Stores booking references, users, amounts, and statuses.
- `booking_seats` – Maps bookings to all selected seats.

## Important Backend Concepts

### Authentication and Authorization
Passwords are hashed using bcryptjs. JWT tokens are generated after successful registration or login and verified through authentication middleware.

### Transaction Management
The booking workflow uses PostgreSQL transactions:

- BEGIN
- Validate selected seats
- Lock selected seat rows using `FOR UPDATE`
- Create the booking record
- Insert selected seats into the booking details table
- Update seat availability
- COMMIT

If an operation fails, the transaction is rolled back.

### Preventing Duplicate Bookings
Row-level locking with `SELECT ... FOR UPDATE` helps prevent concurrent transactions from booking the same available seat.

### Booking History
The booking history API uses the authenticated user's ID to ensure that users retrieve only their own bookings.

## Project Setup

### Prerequisites

- Node.js and npm
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd "booking system"
```

### 2. Configure the Backend

```bash
cd Backend
npm install
```

Create a `.env` file inside the Backend folder:

```env
DB_USER=your_postgres_username
DB_HOST=localhost
DB_NAME=your_database_name
DB_PASSWORD=your_postgres_password
DB_PORT=5432
JWT_SECRET=your_long_random_secret
```

Use your own local PostgreSQL credentials. Never upload `.env` to GitHub.

### 3. Start the Backend

```bash
node server.js
```

Backend URL:

`http://localhost:5000`

### 4. Start the Frontend

Open another terminal:

```bash
cd Frontend
npm install
npm run dev
```

Frontend URL:

`http://localhost:5173`

Make sure PostgreSQL is running and your database tables and sample data have been created before starting the application.

## Future Enhancements

- Payment gateway integration.
- Temporary seat reservation with automatic expiry (TTL).
- Virtual waiting room and queue management.
- Automated unit and integration testing.
- Load testing for high-concurrency booking scenarios.
- Deployment to a cloud platform.

## Project Objective

The objective of FlashBook is to understand and implement a practical full-stack application while exploring REST API development, relational database management, authentication, transaction handling, and concurrency control.

**Note:** FlashBook is an educational project. Payment processing and production-grade queue management are not currently implemented.

## Application Screenshots

### 1. Home Page
![FlashBook Home Page](screenshots/homepage.png)

### 2. Seat Selection
![FlashBook Seat Selection](screenshots/seat-selection.png)

### 3. My Bookings
![FlashBook My Bookings](screenshots/my-bookings.png)
