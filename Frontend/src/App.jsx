
import { useEffect, useState } from 'react';
import './App.css';

function App() {
    // Authentication states
  const [authMode, setAuthMode] = useState(null);
  const [user, setUser] = useState(
    JSON.parse(sessionStorage.getItem('flashbookUser') || 'null')
  );
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authMessage, setAuthMessage] = useState('');
  const [cancellingBookingId, setCancellingBookingId] = useState(null);
const [cancellationMessage, setCancellationMessage] = useState('');
  // My Bookings states
const [activePage, setActivePage] = useState('home');
const [myBookings, setMyBookings] = useState([]);
const [bookingsLoading, setBookingsLoading] = useState(false);
const [bookingsError, setBookingsError] = useState('');
  const [shows, setShows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedShow, setSelectedShow] = useState(null);

  // Seat selection states
  const [showSeatSelection, setShowSeatSelection] = useState(false);
  const [seats, setSeats] = useState([]);
  const [seatsLoading, setSeatsLoading] = useState(false);
  const [seatsError, setSeatsError] = useState('');
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingResult, setBookingResult] = useState(null);

  // Handle Login and Registration
  const handleAuth = async (e) => {
    e.preventDefault();

    setAuthLoading(true);
    setAuthError('');
    setAuthMessage('');

    const form = e.target;
   const name = form.elements.namedItem('name')?.value;
const email = form.elements.namedItem('email').value;
const password = form.elements.namedItem('password').value;
    const endpoint = authMode === 'signup' ? 'register' : 'login';

    try {
      const response = await fetch(
        `http://localhost:5000/api/auth/${endpoint}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ...(authMode === 'signup' && { name }),
            email,
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Authentication failed.');
      }

      sessionStorage.setItem('flashbookToken', data.token);
      sessionStorage.setItem('flashbookUser', JSON.stringify(data.user));

      setUser(data.user);
      setAuthMessage(data.message);
      setAuthMode(null);
      form.reset();

    } catch (error) {
      setAuthError(error.message);
    } finally {
      setAuthLoading(false);
    }
  };

  // Fetch all shows
  useEffect(() => {
    fetch('http://localhost:5000/api/shows')
      .then((response) => {
        if (!response.ok) {
          throw new Error('Failed to fetch shows');
        }

        return response.json();
      })
      .then((data) => {
        setShows(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setError('Unable to load shows.');
        setLoading(false);
      });
  }, []);
  // Fetch bookings for the logged-in user
useEffect(() => {
  if (activePage !== 'bookings' || !user) return;

  const fetchMyBookings = async () => {
    setBookingsLoading(true);
    setBookingsError('');

    try {
      const response = await fetch(
        'http://localhost:5000/api/bookings/my',
        {
          headers: {
            Authorization: `Bearer ${sessionStorage.getItem('flashbookToken')}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Unable to load bookings.');
      }

      setMyBookings(data);
    } catch (error) {
      setBookingsError(error.message);
    } finally {
      setBookingsLoading(false);
    }
  };

  fetchMyBookings();
}, [activePage, user]);

  // Fetch seats whenever seat selection is opened
  useEffect(() => {
    if (!showSeatSelection || !selectedShow) return;

    setSeatsLoading(true);
    setSeatsError('');
    setSeats([]);
    setSelectedSeats([]);

    fetch(
      `http://localhost:5000/api/shows/${selectedShow.show_id}/seats`
    )
      .then((response) => {
        if (!response.ok) {
          throw new Error('Unable to fetch seats');
        }
        return response.json();
      })
      .then((data) => {
        setSeats(data);
        setSeatsLoading(false);
      })
      .catch((err) => {
        console.error('Seat fetching error:', err);
        setSeatsError('Unable to load seats. Please try again.');
        setSeatsLoading(false);
      });
  }, [showSeatSelection, selectedShow]);

//   // Select or deselect a seat
//   const toggleSeat = (seat) => {
//     if (seat.status !== 'AVAILABLE') return;
//     // Confirm booking
// const handleBooking = async () => {
//   if (selectedSeats.length === 0) {
//     return;
//   }

//   setBookingLoading(true);
//   setBookingError('');

//   try {
//     const response = await fetch('http://localhost:5000/api/bookings', {
//       method: 'POST',

//       headers: {
//'Content-Type': 'application/json',
 // 'Authorization': `Bearer ${sessionStorage.getItem('flashbookToken')}`,
//},

//       body: JSON.stringify({
//         user_id: 1,
//         show_id: selectedShow.show_id,
//         show_seat_ids: selectedSeats.map(
//           seat => seat.show_seat_id
//         )
//       })
//     });

//     const data = await response.json();

//     if (!response.ok) {
//       throw new Error(data.error || 'Booking failed.');
//     }

//     setBookingResult(data);
//     setSelectedSeats([]);

//     // Refresh seat availability
//     const seatsResponse = await fetch(
//       `http://localhost:5000/api/shows/${selectedShow.show_id}/seats`
//     );

//     if (seatsResponse.ok) {
//       const updatedSeats = await seatsResponse.json();
//       setSeats(updatedSeats);
//     }

//   } catch (error) {
//     console.error('Booking error:', error);
//     setBookingError(error.message);

//   } finally {
//     setBookingLoading(false);
//   }
// };




  // // Select or deselect a seat
  // const toggleSeat = (seat) => {
  //   if (seat.status !== 'AVAILABLE') return;

  //   setSelectedSeats((previousSeats) => {
  //     const alreadySelected = previousSeats.some(
  //       (item) => item.show_seat_id === seat.show_seat_id
  //     );

  //     if (alreadySelected) {
  //       return previousSeats.filter(
  //         (item) => item.show_seat_id !== seat.show_seat_id
  //       );
  //     }

  //     return [...previousSeats, seat];
  //   });
  // };

  // // Handle booking
  // const handleBooking = async () => {
  //   if (selectedSeats.length === 0 || !selectedShow) return;

  //   setBookingLoading(true);
  //   setBookingError('');

  //   try {
  //     const response = await fetch('http://localhost:5000/api/bookings', {
  //       method: 'POST',
  //       headers: {
  //         'Content-Type': 'application/json',
  //       },
  //       body: JSON.stringify({
  //         user_id: 1,
  //         show_id: selectedShow.show_id,
  //         show_seat_ids: selectedSeats.map(
  //           (seat) => seat.show_seat_id
  //         ),
  //       }),
  //     });

  //     const data = await response.json();

  //     if (!response.ok) {
  //       throw new Error(data.error || 'Booking failed.');
  //     }

  //     setBookingResult(data);
  //     setSelectedSeats([]);

  //     const seatsResponse = await fetch(
  //       `http://localhost:5000/api/shows/${selectedShow.show_id}/seats`
  //     );

  //     if (seatsResponse.ok) {
  //       const updatedSeats = await seatsResponse.json();
  //       setSeats(updatedSeats);
  //     }
  //   } catch (error) {
  //     console.error('Booking error:', error);
  //     setBookingError(error.message);
  //   } finally {
  //     setBookingLoading(false);
  //   }
  // };







  //   setSelectedSeats((previousSeats) => {
  //     const alreadySelected = previousSeats.some(
  //       (item) => item.show_seat_id === seat.show_seat_id
  //     );

  //     if (alreadySelected) {
  //       return previousSeats.filter(
  //         (item) => item.show_seat_id !== seat.show_seat_id
  //       );
  //     }

  //     return [...previousSeats, seat];
  //   });
  // };

  // // Calculate total price
  // const totalPrice =
  //   selectedSeats.length * Number(selectedShow?.ticket_price || 0);

  // // Group seats by row
  // const seatsByRow = seats.reduce((groups, seat) => {
  //   const row = seat.row_label;

  //   if (!groups[row]) {
  //     groups[row] = [];
  //   }

  //   groups[row].push(seat);
  //   return groups;
  // }, {});

  // // Return to shows
  // const backToShows = () => {
  //   setSelectedShow(null);
  //   setShowSeatSelection(false);
  //   setSelectedSeats([]);
  // };



  // Select or deselect a seat
  const toggleSeat = (seat) => {
    if (seat.status !== 'AVAILABLE') return;

    setSelectedSeats((previousSeats) => {
      const alreadySelected = previousSeats.some(
        (item) => item.show_seat_id === seat.show_seat_id
      );

      if (alreadySelected) {
        return previousSeats.filter(
          (item) => item.show_seat_id !== seat.show_seat_id
        );
      }

      return [...previousSeats, seat];
    });
  };

  // Handle booking
  const handleBooking = async () => {
    if (selectedSeats.length === 0 || !selectedShow) return;

    setBookingLoading(true);
    setBookingError('');

    try {
      const response = await fetch('http://localhost:5000/api/bookings', {
        method: 'POST',
        
headers: {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${sessionStorage.getItem('flashbookToken')}`,
},
body: JSON.stringify({
  show_id: selectedShow.show_id,
  show_seat_ids: selectedSeats.map(
    (seat) => seat.show_seat_id
  ),
}),

      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Booking failed.');
      }

      setBookingResult(data);
      setSelectedSeats([]);

      const seatsResponse = await fetch(
        `http://localhost:5000/api/shows/${selectedShow.show_id}/seats`
      );

      if (seatsResponse.ok) {
        const updatedSeats = await seatsResponse.json();
        setSeats(updatedSeats);
      }
    } catch (error) {
      console.error('Booking error:', error);
      setBookingError(error.message);
    } finally {
      setBookingLoading(false);
    }
  };

const handleCancelBooking = async (bookingId) => {
  const confirmed = window.confirm(
    "Are you sure you want to cancel this booking?"
  );

  if (!confirmed) return;

  try {
    setCancellingBookingId(bookingId);
    setCancellationMessage('');

    const token = sessionStorage.getItem('flashbookToken');

    const response = await fetch(
      `http://localhost:5000/api/bookings/${bookingId}/cancel`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Unable to cancel booking.');
    }

    setCancellationMessage(data.message);

    // Refresh the bookings list
    const bookingsResponse = await fetch(
      'http://localhost:5000/api/bookings/my',
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const bookingsData = await bookingsResponse.json();

    if (!bookingsResponse.ok) {
      throw new Error(bookingsData.error || 'Unable to refresh bookings.');
    }

    setMyBookings(bookingsData);

  } catch (error) {
    setCancellationMessage(error.message);
  } finally {
    setCancellingBookingId(null);
  }
};

  // Calculate total price
  const totalPrice =
    selectedSeats.length * Number(selectedShow?.ticket_price || 0);

  // Group seats by row
  const seatsByRow = seats.reduce((groups, seat) => {
    const row = seat.row_label;

    if (!groups[row]) {
      groups[row] = [];
    }

    groups[row].push(seat);
    return groups;
  }, {});

  // Return to shows
  const backToShows = () => {
    setSelectedShow(null);
    setShowSeatSelection(false);
    setSelectedSeats([]);
  };









  return (
    <div className="app">

      {/* NAVBAR */}
      <nav className="navbar">
        <h1 className="logo">
          FlashBook<span>.</span>
        </h1>

        <div className="nav-links">
  <a href="/" onClick={() => setActivePage('home')}>Home</a>
  <a href="#movies">Movies</a>
  <a href="#events" onClick={() => setActivePage('home')}>Events</a>

{user && (
  <button
    className="nav-link"
    onClick={() => {
      setActivePage('bookings');
      setSelectedShow(null);
      setShowSeatSelection(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }}
  >
    My Bookings
  </button>
)}

</div>

        {user ? (
  <div>
    <span>Hi, {user.name}</span>
    <button
      className="login-btn"
      onClick={() => {
        sessionStorage.removeItem('flashbookToken');
        sessionStorage.removeItem('flashbookUser');
        setUser(null);
      }}
    >
      Logout
    </button>
  </div>
) : (
  <div>
    <button
      className="login-btn"
      onClick={() => {
        setAuthMode('login');
        setAuthError('');
        setAuthMessage('');
      }}
    >
      Login
    </button>

    <button
      className="login-btn"
      onClick={() => {
        setAuthMode('signup');
        setAuthError('');
        setAuthMessage('');
      }}
    >
      Sign Up
    </button>
  </div>
)}
      </nav>

      {/* AUTHENTICATION FORM */}
      {authMode && (
        <div className="auth-overlay">
          <div className="auth-card">

            <button
              className="auth-close"
              onClick={() => {
                setAuthMode(null);
                setAuthError('');
              }}
            >
              ×
            </button>

            <h2>
              {authMode === 'signup'
                ? 'Create Your Account'
                : 'Welcome Back!'}
            </h2>

            <p>
              {authMode === 'signup'
                ? 'Join FlashBook and book your favourite experiences.'
                : 'Login to continue with FlashBook.'}
            </p>

            <form onSubmit={handleAuth}>

              {authMode === 'signup' && (
                <input
                  type="text"
                  name="name"
                  placeholder="Full Name"
                  required
                />
              )}

              <input
                type="email"
                name="email"
                placeholder="Email Address"
                required
              />

              <input
                type="password"
                name="password"
                placeholder="Password (minimum 8 characters)"
                minLength={8}
                required
              />

              {authError && (
                <p className="auth-error">{authError}</p>
              )}

              <button
                type="submit"
                className="auth-submit"
                disabled={authLoading}
              >
                {authLoading
                  ? 'Please wait...'
                  : authMode === 'signup'
                    ? 'Create Account'
                    : 'Login'}
              </button>

            </form>

            <p className="auth-switch">
              {authMode === 'signup'
                ? 'Already have an account?'
                : "Don't have an account?"}

              <button
                type="button"
                onClick={() => {
                  setAuthMode(
                    authMode === 'signup' ? 'login' : 'signup'
                  );
                  setAuthError('');
                }}
              >
                {authMode === 'signup' ? ' Login' : ' Sign Up'}
              </button>
            </p>

          </div>
        </div>
      )}

      {/* HERO SECTION */}
     {activePage === 'home' && (
<section className="hero">
        <div className="hero-content">

          <p className="tagline">
            YOUR ENTERTAINMENT, ONE CLICK AWAY
          </p>

          <h1>
            Book your next
            <br />
            <span>great experience.</span>
          </h1>

          <p className="description">
            Discover movies, live shows and events.
            Find your favourite experience and book
            your tickets with ease.
          </p>

          <button
            className="explore-btn"
            onClick={() => {
              setSelectedShow(null);
              setShowSeatSelection(false);

              document.getElementById('events')
                ?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            Explore Events →
          </button>

        </div>
      </section>
)}

{/* MY BOOKINGS PAGE */}
{activePage === 'bookings' && (
  <section className="categories">
    <h2>My Bookings</h2>
    {cancellationMessage && <p>{cancellationMessage}</p>}
    <p>View your ticket booking history.</p>

    {bookingsLoading && <p>Loading your bookings...</p>}

    {bookingsError && (
      <p className="seat-error">{bookingsError}</p>
    )}

    {!bookingsLoading && !bookingsError && myBookings.length === 0 && (
      <p>You haven't made any bookings yet.</p>
    )}

    <div className="category-list">
      {myBookings.map((booking) => (
        <div className="category-card" key={booking.booking_id}>
          <h3>{booking.event_name}</h3>
          <p>Venue: {booking.venue_name}</p>
          <p>Date: {new Date(booking.starts_at).toLocaleString()}</p>
          <p>Seats: {booking.seats}</p>
          <p>Booking Reference: {booking.booking_reference}</p>
          <p>Total Amount: ₹{Number(booking.total_amount).toFixed(2)}</p>
          <p>Status: {booking.booking_status}</p>

{booking.booking_status === 'CONFIRMED' &&
  new Date(booking.starts_at) > new Date() && (
    <button
      className="cancel-booking-btn"
      onClick={() => handleCancelBooking(booking.booking_id)}
      disabled={cancellingBookingId === booking.booking_id}
    >
      {cancellingBookingId === booking.booking_id
        ? 'Cancelling...'
        : 'Cancel Booking'}
    </button>
  )}

        </div>
      ))}
    </div>

    <button
    className="back-btn bookings-back-btn"
      onClick={() => setActivePage('home')}
    >
      ← Back to Home
    </button>
  </section>
)}


      {/* SHOW DETAILS */}
      {selectedShow && !showSeatSelection && (

        <section className="show-details">

          <button
            className="back-btn"
            onClick={backToShows}
          >
            ← Back to Shows
          </button>

          <div className="details-card">

            <span className="details-icon">🎟️</span>

            <h2>{selectedShow.event_name}</h2>

            <p className="details-subtitle">
              Show Information
            </p>

            <div className="details-info">

              <p>
                <strong>Venue:</strong>
                {selectedShow.venue_name}
              </p>

              <p>
                <strong>Date & Time:</strong>
                {new Date(selectedShow.starts_at).toLocaleString()}
              </p>

              <p>
                <strong>Ticket Price:</strong>
                ₹{selectedShow.ticket_price}
              </p>

              <p>
                <strong>Show ID:</strong>
                {selectedShow.show_id}
              </p>

            </div>

            <button
              className="book-btn"
              onClick={() => setShowSeatSelection(true)}
            >
              Book Tickets →
            </button>

          </div>
        </section>
      )}

      {/* SEAT SELECTION */}
      {selectedShow && showSeatSelection && (

        <section className="seat-selection">

          <button
            className="back-btn"
            onClick={() => {
              setShowSeatSelection(false);
              setSelectedSeats([]);
            }}
          >
            ← Back to Show Details
          </button>

          <div className="seat-container">

            <h2>Select Your Seats</h2>

            <p className="seat-movie-name">
              {selectedShow.event_name}
            </p>

            <p className="seat-venue">
              {selectedShow.venue_name}
            </p>

            {/* SCREEN */}
            <div className="cinema-screen">
              SCREEN THIS WAY
            </div>

            {/* SEAT LEGEND */}
            <div className="seat-legend">

              <span>
                <i className="seat-dot available-dot"></i>
                Available
              </span>

              <span>
                <i className="seat-dot selected-dot"></i>
                Selected
              </span>

              <span>
                <i className="seat-dot booked-dot"></i>
                Booked
              </span>

            </div>

            {/* LOADING */}
            {seatsLoading && (
              <p className="seat-message">
                Loading seats...
              </p>
            )}

            {/* ERROR */}
            {seatsError && (
              <p className="seat-error">
                {seatsError}
              </p>
            )}

            {/* SEAT LAYOUT */}
            {!seatsLoading && !seatsError && seats.length > 0 && (

              <div className="seat-layout">

                {Object.entries(seatsByRow).map(([row, rowSeats]) => (

                  <div className="seat-row" key={row}>

                    <span className="row-label">
                      {row}
                    </span>

                    {rowSeats.map((seat) => {

                      const isSelected = selectedSeats.some(
                        (item) =>
                          item.show_seat_id === seat.show_seat_id
                      );

                      let seatClass = 'available';

                      if (seat.status !== 'AVAILABLE') {
                        seatClass = 'booked';
                      } else if (isSelected) {
                        seatClass = 'selected';
                      }

                      return (
                        <button
                          key={seat.show_seat_id}
                          className={`seat ${seatClass}`}
                          disabled={seat.status !== 'AVAILABLE'}
                          onClick={() => toggleSeat(seat)}
                          title={`${seat.row_label}${seat.seat_number} - ${seat.seat_type}`}
                        >
                          {seat.seat_number}
                        </button>
                      );

                    })}

                  </div>

                ))}

              </div>
            )}

            {!seatsLoading && !seatsError && seats.length === 0 && (
              <p className="seat-message">
                No seats found for this show.
              </p>
            )}

            
{/* SELECTED SEATS SUMMARY */}
<div className="booking-summary">

  {!bookingResult && (
    <>
      <h3>Booking Summary</h3>

      <p>
        Selected Seats:
        <strong>
          {selectedSeats.length > 0
            ? selectedSeats
                .map((seat) => `${seat.row_label}${seat.seat_number}`)
                .join(', ')
            : ' None'}
        </strong>
      </p>

      <p>
        Number of Tickets:
        <strong>{selectedSeats.length}</strong>
      </p>

      <p>
        Price Per Ticket:
        <strong>₹{selectedShow.ticket_price}</strong>
      </p>

      <div className="total-price">
        Total Amount: ₹{totalPrice.toFixed(2)}
      </div>
    </>
  )}

  {bookingError && (
    <p className="seat-error">{bookingError}</p>
  )}

  {bookingResult ? (
    <div className="booking-confirmation">

      <h2>🎉 Booking Confirmed!</h2>

      <p>Your tickets have been booked successfully.</p>

      <hr />

      <p>
        Booking Reference:
        <strong>{bookingResult.booking_reference}</strong>
      </p>

      <p>
        Selected Seats:
        <strong>
          {bookingResult.seats
            .map((seat) => seat.seat_label)
            .join(', ')}
        </strong>
      </p>

      <p>
        Total Amount:
        <strong>
          ₹{Number(bookingResult.total_amount).toFixed(2)}
        </strong>
      </p>

      <p>
        Status:
        <strong>{bookingResult.booking_status}</strong>
      </p>

      <button
        className="confirm-booking-btn"
        onClick={() => {
          setBookingResult(null);
          setSelectedShow(null);
          setShowSeatSelection(false);
          setSelectedSeats([]);

          window.scrollTo({
            top: 0,
            behavior: 'smooth'
          });
        }}
      >
        Back to Home →
      </button>

    </div>
  ) : (
    <button
      className="confirm-booking-btn"
      disabled={selectedSeats.length === 0 || bookingLoading}
      onClick={handleBooking}
    >
      {bookingLoading
        ? 'Processing Booking...'
        : 'Continue to Booking →'}
    </button>
  )}

</div>


          </div>

        </section>
      )}

      {/* SHOW LIST */}
      {activePage === 'home' && !selectedShow && (

        <section className="categories" id="events">

          <h2>Explore Experiences</h2>

          <p>Find something exciting to do.</p>

          {loading && <p>Loading shows...</p>}

          {error && <p>{error}</p>}

          <div className="category-list">

            {shows.map((show) => (

              <div
                className="category-card"
                key={show.show_id}
                onClick={() => {
                  setSelectedShow(show);
                  setShowSeatSelection(false);
                  window.scrollTo({
                    top: 0,
                    behavior: 'smooth'
                  });
                }}
                style={{ cursor: 'pointer' }}
              >

                <span>🎟️</span>

                <h3>{show.event_name}</h3>

                <p>{show.venue_name}</p>

                <p>
                  {new Date(show.starts_at).toLocaleString()}
                </p>

                <p>
                  Ticket Price: ₹{show.ticket_price}
                </p>

                <p className="view-details">
                  View Details →
                </p>

              </div>

            ))}

          </div>

          {!loading && !error && shows.length === 0 && (
            <p>No shows available currently.</p>
          )}

        </section>
      )}

    </div>
  );
}

export default App;
