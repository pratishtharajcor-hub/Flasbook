const express = require("express");
const cors = require("cors");
const pool = require("./db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
pool.query("SELECT NOW()")
    .then((result) => {
        console.log("Database connected successfully!");
        console.log(result.rows[0]);
    })
    .catch((error) => {
        console.error("Database connection failed:", error.message);
    });

const app = express();

app.use(cors());
app.use(express.json());

// USER REGISTRATION
app.post("/api/auth/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (
            !name?.trim() ||
            !email?.trim() ||
            !password
        ) {
            return res.status(400).json({
                error: "Name, email and password are required."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                error: "Password must contain at least 8 characters."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await pool.query(
            "SELECT user_id FROM users WHERE LOWER(email) = $1",
            [normalizedEmail]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                error: "An account with this email already exists."
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const result = await pool.query(
            `INSERT INTO users (name, email, password_hash)
             VALUES ($1, $2, $3)
             RETURNING user_id, name, email`,
            [name.trim(), normalizedEmail, passwordHash]
        );

        const user = result.rows[0];

        const token = jwt.sign(
            {
                user_id: user.user_id,
                email: user.email
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.status(201).json({
            message: "Registration successful!",
            token,
            user
        });

    } catch (error) {
        console.error("Registration error:", error.message);
        res.status(500).json({
            error: "Unable to register. Please try again."
        });
    }
});

// USER LOGIN
app.post("/api/auth/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email?.trim() || !password) {
            return res.status(400).json({
                error: "Email and password are required."
            });
        }

        const result = await pool.query(
            `SELECT user_id, name, email, password_hash
             FROM users
             WHERE LOWER(email) = $1`,
            [email.trim().toLowerCase()]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                error: "Invalid email or password."
            });
        }

        const user = result.rows[0];

        const passwordMatches = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                error: "Invalid email or password."
            });
        }

        const token = jwt.sign(
            {
                user_id: user.user_id,
                email: user.email
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.json({
            message: "Login successful!",
            token,
            user: {
                user_id: user.user_id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);
        res.status(500).json({
            error: "Unable to login. Please try again."
        });
    }
});



// AUTHENTICATION MIDDLEWARE
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            error: "Please login to continue."
        });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            error: "Authentication token is missing."
        });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({
                error: "Invalid or expired login session."
            });
        }

        if (!user || !user.user_id) {
            return res.status(403).json({
                error: "Invalid authentication token."
            });
        }

        req.user = user;
        next();
    });
};


// Test server
app.get("/", (req, res) => {
    res.send("FlashBook API is running!");
});

// Get all venues
app.get("/api/venues", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM venues"
        );
        res.json(result.rows);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ error: error.message });
    }
});

// Get all shows
app.get("/api/shows", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                s.show_id,
                e.title AS event_name,
                v.venue_name,
                s.starts_at,
                s.ticket_price
            FROM shows s
            JOIN events e
                ON s.event_id = e.event_id
            JOIN venues v
                ON s.venue_id = v.venue_id
            ORDER BY s.starts_at;
        `);

        res.json(result.rows);

    } catch (error) {
        console.error("Shows API error:", error.message);
        res.status(500).json({ error: error.message });
    }
});

// Get seats for a particular show
app.get("/api/shows/:showId/seats", async (req, res) => {
    try {
        const { showId } = req.params;

        const result = await pool.query(
            `SELECT
                ss.show_seat_id,
                ss.show_id,
                s.seat_id,
                s.row_label,
                s.seat_number,
                s.seat_type,
                ss.status
             FROM show_seats ss
             JOIN seats s
                ON ss.seat_id = s.seat_id
             WHERE ss.show_id = $1
             ORDER BY s.row_label, s.seat_number`,
            [showId]
        );

        res.json(result.rows);

    } catch (error) {
        console.error("Seats API error:", error.message);
        res.status(500).json({ error: error.message });
    }
});
// Create a booking
app.post("/api/bookings", authenticateToken, async (req, res) => {
    const client = await pool.connect();

    try {
        const { show_id, show_seat_ids } = req.body;
const user_id = req.user.user_id;

        // Validate input
        if (
    !show_id ||
    !Array.isArray(show_seat_ids) ||
    show_seat_ids.length === 0
) {
            return res.status(400).json({
                error: "Please provide user, show and seat details."
            });
        }

        // Prevent duplicate seat IDs
        const uniqueSeatIds = [...new Set(show_seat_ids.map(Number))];

        if (
            uniqueSeatIds.length !== show_seat_ids.length ||
            uniqueSeatIds.some(id => !Number.isSafeInteger(id) || id <= 0)
        ) {
            return res.status(400).json({
                error: "Invalid or duplicate seat IDs."
            });
        }

        await client.query("BEGIN");

        // Get ticket price
        const showResult = await client.query(
            `SELECT ticket_price
             FROM shows
             WHERE show_id = $1`,
            [show_id]
        );

        if (showResult.rows.length === 0) {
            throw new Error("Show not found.");
        }

        const ticketPrice = Number(showResult.rows[0].ticket_price);

        // Lock and verify selected seats
        const seatResult = await client.query(
            `SELECT
                ss.show_seat_id,
                ss.status,
                s.row_label,
                s.seat_number
             FROM show_seats ss
             JOIN seats s
                ON ss.seat_id = s.seat_id
             WHERE ss.show_id = $1
             AND ss.show_seat_id = ANY($2::bigint[])
             FOR UPDATE OF ss`,
            [show_id, uniqueSeatIds]
        );

        if (seatResult.rows.length !== uniqueSeatIds.length) {
            throw new Error("Some selected seats do not belong to this show.");
        }

        const unavailableSeats = seatResult.rows.filter(
            seat => seat.status !== "AVAILABLE"
        );

        if (unavailableSeats.length > 0) {
            throw new Error("Some seats are already booked. Please select again.");
        }

        const totalAmount = ticketPrice * uniqueSeatIds.length;

        // Generate booking reference
        const bookingReference =
            "FB-" + Date.now() + "-" +
            require("crypto").randomBytes(3).toString("hex").toUpperCase();

        // Create booking
        // The first seat is stored here because your bookings
        // table currently has a show_seat_id column.
        const bookingResult = await client.query(
            `INSERT INTO bookings
                (user_id, show_seat_id, booking_reference,
                 total_amount, booking_status)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING booking_id, booking_reference,
                       total_amount, booking_status, created_at`,
            [
                user_id,
                uniqueSeatIds[0],
                bookingReference,
                totalAmount,
                "CONFIRMED"
            ]
        );

        const booking = bookingResult.rows[0];

        // Insert all seats into booking_seats
        for (const seatId of uniqueSeatIds) {
            await client.query(
                `INSERT INTO booking_seats
                    (booking_id, show_seat_id)
                 VALUES ($1, $2)`,
                [booking.booking_id, seatId]
            );
        }

        // Update seat status
        await client.query(
            `UPDATE show_seats
             SET status = 'BOOKED',
                 held_by_user_id = NULL,
                 booked_at = CURRENT_TIMESTAMP
             WHERE show_id = $1
             AND show_seat_id = ANY($2::bigint[])`,
            [show_id, uniqueSeatIds]
        );

        // Commit transaction
        await client.query("COMMIT");

        res.status(201).json({
            message: "Booking successful!",
            booking_id: booking.booking_id,
            booking_reference: booking.booking_reference,
            booking_status: booking.booking_status,
            total_amount: booking.total_amount,
            created_at: booking.created_at,
            seats: seatResult.rows.map(seat => ({
                show_seat_id: seat.show_seat_id,
                seat_label: `${seat.row_label}${seat.seat_number}`
            }))
        });

    
} catch (error) {
    await client.query("ROLLBACK").catch(() => {});

    console.error("Booking API error:", error.message);

    const clientErrors = [
        "Show not found.",
        "Some selected seats do not belong to this show.",
        "Some seats are already booked. Please select again."
    ];

    if (clientErrors.includes(error.message)) {
        return res.status(
            error.message.includes("already booked") ? 409 : 400
        ).json({
            error: error.message
        });
    }

    res.status(500).json({
        error: "Unable to complete booking. Please try again."
    });


    } finally {
        client.release();
    }
});

// GET BOOKINGS FOR THE LOGGED-IN USER
app.get("/api/bookings/my", authenticateToken, async (req, res) => {
    try {
        const user_id = req.user.user_id;

        const result = await pool.query(
            `SELECT
                b.booking_id,
                b.booking_reference,
                b.total_amount,
                b.booking_status,
                b.created_at,
                e.title AS event_name,
                v.venue_name,
                sh.starts_at,
                COALESCE(
                    STRING_AGG(
                        s.row_label || s.seat_number,
                        ', ' ORDER BY s.row_label, s.seat_number
                    ),
                    'N/A'
                ) AS seats
            FROM bookings b
            JOIN booking_seats bs
                ON b.booking_id = bs.booking_id
            JOIN show_seats ss
                ON bs.show_seat_id = ss.show_seat_id
            JOIN seats s
                ON ss.seat_id = s.seat_id
            JOIN shows sh
                ON ss.show_id = sh.show_id
            JOIN events e
                ON sh.event_id = e.event_id
            JOIN venues v
                ON sh.venue_id = v.venue_id
            WHERE b.user_id = $1
            GROUP BY
                b.booking_id,
                b.booking_reference,
                b.total_amount,
                b.booking_status,
                b.created_at,
                e.title,
                v.venue_name,
                sh.starts_at
            ORDER BY b.created_at DESC`,
            [user_id]
        );

        res.json(result.rows);

    } catch (error) {
        console.error("My bookings API error:", error.message);

        res.status(500).json({
            error: "Unable to fetch your bookings."
        });
    }
});

// CANCEL A BOOKING
app.patch("/api/bookings/:bookingId/cancel", authenticateToken, async (req, res) => {
    const client = await pool.connect();

    try {
        const { bookingId } = req.params;
        const user_id = req.user.user_id;

        await client.query("BEGIN");

        // Lock and verify booking ownership
        const bookingResult = await client.query(
            `SELECT
                b.booking_id,
                b.booking_status,
                sh.starts_at
             FROM bookings b
             JOIN booking_seats bs
                ON b.booking_id = bs.booking_id
             JOIN show_seats ss
                ON bs.show_seat_id = ss.show_seat_id
             JOIN shows sh
                ON ss.show_id = sh.show_id
             WHERE b.booking_id = $1
               AND b.user_id = $2
             FOR UPDATE OF b`,
            [bookingId, user_id]
        );

        if (bookingResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                error: "Booking not found."
            });
        }

        const booking = bookingResult.rows[0];

        if (booking.booking_status !== "CONFIRMED") {
            await client.query("ROLLBACK");
            return res.status(400).json({
                error: "Only confirmed bookings can be cancelled."
            });
        }

        if (new Date(booking.starts_at) <= new Date()) {
            await client.query("ROLLBACK");
            return res.status(400).json({
                error: "Bookings cannot be cancelled after the show starts."
            });
        }

        // Lock all seats belonging to this booking
        const seatResult = await client.query(
            `SELECT ss.show_seat_id
             FROM booking_seats bs
             JOIN show_seats ss
                ON bs.show_seat_id = ss.show_seat_id
             WHERE bs.booking_id = $1
             ORDER BY ss.show_seat_id
             FOR UPDATE OF ss`,
            [bookingId]
        );

        // Update booking status
        await client.query(
            `UPDATE bookings
             SET booking_status = 'CANCELLED'
             WHERE booking_id = $1`,
            [bookingId]
        );

        // Release all seats
        await client.query(
            `UPDATE show_seats
             SET status = 'AVAILABLE',
                 held_by_user_id = NULL,
                 booked_at = NULL
             WHERE show_seat_id = ANY($1::bigint[])`,
            [seatResult.rows.map(seat => seat.show_seat_id)]
        );

        await client.query("COMMIT");

        res.json({
            message: "Booking cancelled successfully."
        });

    } catch (error) {
        await client.query("ROLLBACK").catch(() => {});

        console.error("Cancellation API error:", error.message);

        res.status(500).json({
            error: "Unable to cancel booking. Please try again."
        });

    } finally {
        client.release();
    }
});

// Start server LAST
const PORT = 5000;

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
