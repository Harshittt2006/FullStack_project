const API_URL = 'https://demohotelsapi.pythonanywhere.com/hotels/';
const STATE = {
  hotels: [],
  filteredHotelsCount: 0,
  page: 1,
  limit: 12,
  search: '',
  location: '',
  minPrice: '',
  maxPrice: '',
  rating: '',
  sortBy: '',
  bookings: JSON.parse(localStorage.getItem('luxehaven_bookings') || '[]')
};

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  setupNav();
  setupSearchAndFilters();
  setupPagination();
  setupBookingsTab();
  setupAdminDashboard();
  loadHotels();
});

function initTheme() {
  const savedTheme = localStorage.getItem('luxehaven_theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);
  const themeToggle = document.getElementById('theme-toggle');
  themeToggle.innerHTML = savedTheme === 'dark' ? '<i class="bi bi-sun"></i>' : '<i class="bi bi-moon-stars"></i>';
  themeToggle.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('luxehaven_theme', newTheme);
    themeToggle.innerHTML = newTheme === 'dark' ? '<i class="bi bi-sun"></i>' : '<i class="bi bi-moon-stars"></i>';
  });
}

function setupNav() {
  const navExplore = document.getElementById('nav-explore');
  const navBookings = document.getElementById('nav-bookings');
  const navAdmin = document.getElementById('nav-admin');

  const exploreSection = document.getElementById('explore-section');
  const bookingsSection = document.getElementById('bookings-section');
  const adminSection = document.getElementById('admin-section');

  const sections = [exploreSection, bookingsSection, adminSection];
  const buttons = [navExplore, navBookings, navAdmin];

  function switchTab(targetBtn, targetSec) {
    buttons.forEach(btn => btn.classList.remove('active'));
    sections.forEach(sec => sec.classList.remove('active'));
    targetBtn.classList.add('active');
    targetSec.classList.add('active');
  }

  navExplore.addEventListener('click', () => switchTab(navExplore, exploreSection));
  navBookings.addEventListener('click', () => {
    switchTab(navBookings, bookingsSection);
    renderBookings();
  });
  navAdmin.addEventListener('click', () => {
    switchTab(navAdmin, adminSection);
    loadAdminHotels();
  });
}

function setupSearchAndFilters() {
  const searchInput = document.getElementById('search-input');
  const locationSelect = document.getElementById('location-select');
  const minPriceInput = document.getElementById('min-price');
  const maxPriceInput = document.getElementById('max-price');
  const sortSelect = document.getElementById('sort-select');
  const searchBtn = document.getElementById('search-btn');
  const clearFiltersBtn = document.getElementById('clear-filters');
  const ratingBtns = document.querySelectorAll('.rating-btn');

  searchBtn.addEventListener('click', () => {
    STATE.search = searchInput.value.trim();
    STATE.location = locationSelect.value;
    STATE.page = 1;
    loadHotels();
  });

  searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      STATE.search = searchInput.value.trim();
      STATE.location = locationSelect.value;
      STATE.page = 1;
      loadHotels();
    }
  });

  locationSelect.addEventListener('change', () => {
    STATE.location = locationSelect.value;
    STATE.page = 1;
    loadHotels();
  });

  minPriceInput.addEventListener('input', () => {
    STATE.minPrice = minPriceInput.value;
    STATE.page = 1;
    loadHotels();
  });

  maxPriceInput.addEventListener('input', () => {
    STATE.maxPrice = maxPriceInput.value;
    STATE.page = 1;
    loadHotels();
  });

  sortSelect.addEventListener('change', () => {
    STATE.sortBy = sortSelect.value;
    STATE.page = 1;
    loadHotels();
  });

  ratingBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.classList.contains('active')) {
        btn.classList.remove('active');
        STATE.rating = '';
      } else {
        ratingBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        STATE.rating = btn.dataset.rating;
      }
      STATE.page = 1;
      loadHotels();
    });
  });

  clearFiltersBtn.addEventListener('click', () => {
    searchInput.value = '';
    locationSelect.value = '';
    minPriceInput.value = '';
    maxPriceInput.value = '';
    sortSelect.value = '';
    ratingBtns.forEach(b => b.classList.remove('active'));

    STATE.search = '';
    STATE.location = '';
    STATE.minPrice = '';
    STATE.maxPrice = '';
    STATE.rating = '';
    STATE.sortBy = '';
    STATE.page = 1;
    loadHotels();
  });
}

function setupPagination() {
  const prevBtn = document.getElementById('prev-page');
  const nextBtn = document.getElementById('next-page');

  prevBtn.addEventListener('click', () => {
    if (STATE.page > 1) {
      STATE.page--;
      loadHotels();
    }
  });

  nextBtn.addEventListener('click', () => {
    STATE.page++;
    loadHotels();
  });
}

async function loadHotels() {
  const grid = document.getElementById('hotels-grid');
  const countLabel = document.getElementById('results-count');
  grid.innerHTML = '<div class="spinner-container"><div class="spinner"></div></div>';

  try {
    const skip = (STATE.page - 1) * STATE.limit;
    let url = `${API_URL}?limit=${STATE.limit}&skip=${skip}`;

    if (STATE.search) url += `&search=${encodeURIComponent(STATE.search)}`;
    if (STATE.location) url += `&location=${encodeURIComponent(STATE.location)}`;
    if (STATE.minPrice) url += `&min_price=${STATE.minPrice}`;
    if (STATE.maxPrice) url += `&max_price=${STATE.maxPrice}`;
    if (STATE.rating) url += `&min_rating=${STATE.rating}`;
    if (STATE.sortBy) url += `&order_by=${STATE.sortBy}`;

    const res = await fetch(url);
    const result = await res.json();

    if (result && result.data) {
      STATE.hotels = result.data;
      STATE.filteredHotelsCount = result.returned || result.data.length;
      renderHotels(result.data);
      countLabel.textContent = `Showing ${result.data.length} hotels of ${result.count || result.data.length}`;
      updatePaginationControls(result.count || result.data.length);
    } else {
      grid.innerHTML = '<div class="no-results">No hotels found. Try modifying your search filter criteria.</div>';
      countLabel.textContent = '0 hotels found';
      updatePaginationControls(0);
    }
  } catch (err) {
    grid.innerHTML = '<div class="error-placeholder">Error fetching hotels from the API. Please try again.</div>';
    showToast('Failed to fetch hotels from API', 'error');
  }
}

function renderHotels(hotels) {
  const grid = document.getElementById('hotels-grid');
  if (hotels.length === 0) {
    grid.innerHTML = '<div class="no-results">No hotels match your filters.</div>';
    return;
  }

  grid.innerHTML = hotels.map(hotel => `
    <div class="hotel-card" onclick="openHotelDetail(${hotel.id})">
      <div class="card-image-wrapper">
        <img src="${hotel.thumbnail || 'https://images.unsplash.com/photo-1566073771259-6a8506099945'}" alt="${hotel.name}">
        <span class="card-badge"><i class="bi bi-geo-alt-fill text-primary"></i> ${hotel.location}</span>
        <span class="card-badge rating"><i class="bi bi-star-fill text-warning"></i> ${hotel.rating || 'N/A'}</span>
      </div>
      <div class="card-content">
        <h3>${hotel.name}</h3>
        <p>${hotel.description || 'No description available for this luxury property.'}</p>
        <div class="card-footer">
          <div class="card-price">
            <span class="amount">₹${parseFloat(hotel.price).toLocaleString('en-IN')}</span>
            <span class="unit">per night</span>
          </div>
          <button class="btn-primary">View Stay</button>
        </div>
      </div>
    </div>
  `).join('');
}

function updatePaginationControls(totalCount) {
  const prevBtn = document.getElementById('prev-page');
  const nextBtn = document.getElementById('next-page');
  const pageNum = document.getElementById('page-num');

  pageNum.textContent = `Page ${STATE.page}`;
  prevBtn.disabled = STATE.page === 1;
  const maxPage = Math.ceil(totalCount / STATE.limit);
  nextBtn.disabled = STATE.page >= maxPage || STATE.hotels.length < STATE.limit;
}

async function openHotelDetail(id) {
  const modal = document.getElementById('hotel-modal');
  const closeBtns = modal.querySelectorAll('.close-modal');

  try {
    const res = await fetch(`${API_URL}${id}/`);
    const result = await res.json();
    const hotel = result.data;

    if (!hotel) return;

    document.getElementById('modal-name').textContent = hotel.name;
    document.getElementById('modal-location').textContent = hotel.location;
    document.getElementById('modal-rating').querySelector('span').textContent = hotel.rating || 'N/A';
    document.getElementById('modal-description').textContent = hotel.description || 'No description available.';
    document.getElementById('modal-price').textContent = `₹${parseFloat(hotel.price).toLocaleString('en-IN')}`;

    const mainImg = document.getElementById('modal-main-img');
    mainImg.src = hotel.thumbnail || 'https://images.unsplash.com/photo-1566073771259-6a8506099945';

    const thumbnails = document.getElementById('modal-thumbnails');
    thumbnails.innerHTML = '';

    const allPhotos = hotel.photos && hotel.photos.length > 0 ? hotel.photos : [
      hotel.thumbnail,
      'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa',
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b',
      'https://images.unsplash.com/photo-1566073771259-6a8506099945'
    ];

    allPhotos.forEach((photoUrl, idx) => {
      if (!photoUrl) return;
      const img = document.createElement('img');
      img.src = photoUrl;
      img.classList.toggle('active', idx === 0);
      img.addEventListener('click', () => {
        mainImg.src = photoUrl;
        thumbnails.querySelectorAll('img').forEach(i => i.classList.remove('active'));
        img.classList.add('active');
      });
      thumbnails.appendChild(img);
    });

    const bookingForm = document.getElementById('booking-form');
    bookingForm.onsubmit = (e) => {
      e.preventDefault();
      handleBookingSubmit(hotel);
    };

    setupBookingCalculations(parseFloat(hotel.price));

    modal.classList.add('active');

    const closeModalFunc = () => {
      modal.classList.remove('active');
      bookingForm.reset();
      document.getElementById('booking-summary').style.display = 'none';
    };

    closeBtns.forEach(btn => btn.onclick = closeModalFunc);
    window.onclick = (e) => {
      if (e.target === modal) closeModalFunc();
    };
  } catch (err) {
    showToast('Failed to load hotel detail', 'error');
  }
}

function setupBookingCalculations(pricePerNight) {
  const checkIn = document.getElementById('check-in');
  const checkOut = document.getElementById('check-out');
  const summary = document.getElementById('booking-summary');
  const daysLabel = document.getElementById('summary-days-label');
  const basePrice = document.getElementById('summary-base-price');
  const totalPrice = document.getElementById('summary-total-price');

  const today = new Date().toISOString().split('T')[0];
  checkIn.min = today;
  checkIn.addEventListener('change', () => {
    checkOut.min = checkIn.value;
    updateSummary();
  });
  checkOut.addEventListener('change', updateSummary);

  function updateSummary() {
    if (checkIn.value && checkOut.value) {
      const inDate = new Date(checkIn.value);
      const outDate = new Date(checkOut.value);
      const timeDiff = outDate - inDate;
      const days = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));

      if (days > 0) {
        const rawBase = pricePerNight * days;
        const total = rawBase + 850;

        daysLabel.textContent = `₹${pricePerNight.toLocaleString('en-IN')} x ${days} nights`;
        basePrice.textContent = `₹${rawBase.toLocaleString('en-IN')}`;
        totalPrice.textContent = `₹${total.toLocaleString('en-IN')}`;
        summary.style.display = 'block';
      } else {
        summary.style.display = 'none';
      }
    } else {
      summary.style.display = 'none';
    }
  }
}

function handleBookingSubmit(hotel) {
  const checkInVal = document.getElementById('check-in').value;
  const checkOutVal = document.getElementById('check-out').value;
  const guestsVal = document.getElementById('guests').value;

  const inDate = new Date(checkInVal);
  const outDate = new Date(checkOutVal);
  const days = Math.ceil((outDate - inDate) / (1000 * 60 * 60 * 24));

  const booking = {
    id: 'LH-' + Date.now(),
    hotelId: hotel.id,
    hotelName: hotel.name,
    hotelLocation: hotel.location,
    hotelThumbnail: hotel.thumbnail,
    pricePerNight: parseFloat(hotel.price),
    checkIn: checkInVal,
    checkOut: checkOutVal,
    days: days,
    guests: guestsVal,
    tax: 850,
    totalPrice: (parseFloat(hotel.price) * days) + 850,
    bookingDate: new Date().toLocaleDateString('en-IN')
  };

  STATE.bookings.push(booking);
  localStorage.setItem('luxehaven_bookings', JSON.stringify(STATE.bookings));

  document.getElementById('hotel-modal').classList.remove('active');
  document.getElementById('booking-form').reset();
  document.getElementById('booking-summary').style.display = 'none';

  showToast(`Successfully booked stay at ${hotel.name}!`, 'success');
}

function setupBookingsTab() {
  const modal = document.getElementById('invoice-modal');
  const closeBtns = modal.querySelectorAll('.close-modal');

  const closeModalFunc = () => modal.classList.remove('active');
  closeBtns.forEach(btn => btn.onclick = closeModalFunc);
}

function renderBookings() {
  const container = document.getElementById('bookings-list');
  if (STATE.bookings.length === 0) {
    container.innerHTML = '<div class="no-bookings">You have no booked stays yet. Start exploring properties to book a room.</div>';
    return;
  }

  container.innerHTML = STATE.bookings.map(booking => `
    <div class="booking-card">
      <div class="booking-card-header">
        <div>
          <h3>${booking.hotelName}</h3>
          <span class="badge">${booking.hotelLocation}</span>
        </div>
        <button class="btn-icon text-danger" onclick="cancelBooking('${booking.id}')"><i class="bi bi-trash"></i></button>
      </div>
      <div class="booking-dates">
        <div><i class="bi bi-calendar-event"></i> Check In: ${booking.checkIn}</div>
        <div><i class="bi bi-calendar-event"></i> Check Out: ${booking.checkOut}</div>
      </div>
      <div class="booking-meta">
        <span>Nights: <strong>${booking.days}</strong></span>
        <span>Guests: <strong>${booking.guests}</strong></span>
        <span>Total: <strong>₹${booking.totalPrice.toLocaleString('en-IN')}</strong></span>
      </div>
      <div class="booking-actions">
        <button class="btn-primary w-full" onclick="viewInvoice('${booking.id}')"><i class="bi bi-file-earmark-spreadsheet"></i> View Invoice</button>
      </div>
    </div>
  `).join('');
}

function cancelBooking(id) {
  if (confirm('Are you sure you want to cancel this reservation?')) {
    STATE.bookings = STATE.bookings.filter(b => b.id !== id);
    localStorage.setItem('luxehaven_bookings', JSON.stringify(STATE.bookings));
    renderBookings();
    showToast('Reservation cancelled successfully.', 'success');
  }
}

function viewInvoice(id) {
  const booking = STATE.bookings.find(b => b.id === id);
  if (!booking) return;

  const invoiceBody = document.getElementById('invoice-body');
  invoiceBody.innerHTML = `
    <div class="invoice-detail-grid">
      <div>
        <p class="text-tertiary">Booking ID</p>
        <p><strong>${booking.id}</strong></p>
      </div>
      <div>
        <p class="text-tertiary">Date Placed</p>
        <p><strong>${booking.bookingDate}</strong></p>
      </div>
      <div>
        <p class="text-tertiary">Billing Guest</p>
        <p><strong>Valued Guest</strong></p>
      </div>
      <div>
        <p class="text-tertiary">Stays Location</p>
        <p><strong>${booking.hotelName}, ${booking.hotelLocation}</strong></p>
      </div>
    </div>
    <hr>
    <div class="invoice-totals">
      <div class="summary-line">
        <span>Room Charge (₹${booking.pricePerNight.toLocaleString('en-IN')} x ${booking.days} nights)</span>
        <span>₹${(booking.pricePerNight * booking.days).toLocaleString('en-IN')}</span>
      </div>
      <div class="summary-line">
        <span>Resort Tax & Base Fees</span>
        <span>₹${booking.tax}</span>
      </div>
      <hr>
      <div class="summary-line total">
        <span>Total Charges Paid</span>
        <span>₹${booking.totalPrice.toLocaleString('en-IN')}</span>
      </div>
    </div>
  `;

  document.getElementById('invoice-modal').classList.add('active');
}

function setupAdminDashboard() {
  const addBtn = document.getElementById('btn-add-hotel');
  const modal = document.getElementById('admin-modal');
  const form = document.getElementById('hotel-form');
  const closeBtns = modal.querySelectorAll('.close-modal, .close-modal-btn');

  addBtn.addEventListener('click', () => {
    document.getElementById('admin-modal-title').textContent = 'Add Hotel';
    form.reset();
    document.getElementById('hotel-id').value = '';
    modal.classList.add('active');
  });

  const closeModalFunc = () => modal.classList.remove('active');
  closeBtns.forEach(btn => btn.onclick = closeModalFunc);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    saveHotelSubmit();
  });
}

async function loadAdminHotels() {
  const list = document.getElementById('admin-hotels-list');
  list.innerHTML = '<tr><td colspan="6" class="text-center">Loading hotels details database...</td></tr>';

  try {
    const res = await fetch(`${API_URL}?limit=100`);
    const result = await res.json();

    if (result && result.data) {
      renderAdminHotels(result.data);
    } else {
      list.innerHTML = '<tr><td colspan="6" class="text-center">No hotels found in the system.</td></tr>';
    }
  } catch (err) {
    list.innerHTML = '<tr><td colspan="6" class="text-center text-danger">Error fetching data tables from API.</td></tr>';
  }
}

function renderAdminHotels(hotels) {
  const list = document.getElementById('admin-hotels-list');
  list.innerHTML = hotels.map(hotel => `
    <tr>
      <td><img src="${hotel.thumbnail || 'https://images.unsplash.com/photo-1566073771259-6a8506099945'}" alt="${hotel.name}"></td>
      <td><h4>${hotel.name}</h4></td>
      <td>${hotel.location}</td>
      <td>₹${parseFloat(hotel.price).toLocaleString('en-IN')}</td>
      <td><i class="bi bi-star-fill text-warning"></i> ${hotel.rating || 'N/A'}</td>
      <td>
        <div class="admin-table-actions">
          <button class="btn-icon" onclick="editAdminHotel(${hotel.id})"><i class="bi bi-pencil"></i></button>
          <button class="btn-icon text-danger" onclick="deleteAdminHotel(${hotel.id})"><i class="bi bi-trash"></i></button>
        </div>
      </td>
    </tr>
  `).join('');
}

async function editAdminHotel(id) {
  const modal = document.getElementById('admin-modal');
  document.getElementById('admin-modal-title').textContent = 'Edit Hotel';

  try {
    const res = await fetch(`${API_URL}${id}/`);
    const result = await res.json();
    const hotel = result.data;

    if (!hotel) return;

    document.getElementById('hotel-id').value = hotel.id;
    document.getElementById('hotel-name-input').value = hotel.name;
    document.getElementById('hotel-location-input').value = hotel.location;
    document.getElementById('hotel-price-input').value = hotel.price;
    document.getElementById('hotel-rating-input').value = hotel.rating;
    document.getElementById('hotel-thumbnail-input').value = hotel.thumbnail;
    document.getElementById('hotel-desc-input').value = hotel.description || '';

    modal.classList.add('active');
  } catch (err) {
    showToast('Failed to retrieve hotel data', 'error');
  }
}

async function saveHotelSubmit() {
  const id = document.getElementById('hotel-id').value;
  const name = document.getElementById('hotel-name-input').value;
  const location = document.getElementById('hotel-location-input').value;
  const price = document.getElementById('hotel-price-input').value;
  const rating = document.getElementById('hotel-rating-input').value;
  const thumbnail = document.getElementById('hotel-thumbnail-input').value;
  const description = document.getElementById('hotel-desc-input').value;

  const hotelData = { name, location, price, rating, thumbnail, description };

  try {
    let response;
    if (id) {
      response = await fetch(`${API_URL}${id}/`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(hotelData)
      });
    } else {
      response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(hotelData)
      });
    }

    if (response.ok) {
      showToast(id ? 'Hotel updated successfully' : 'Hotel added successfully', 'success');
      document.getElementById('admin-modal').classList.remove('active');
      loadAdminHotels();
      loadHotels();
    } else {
      const errRes = await response.json();
      showToast(errRes.message || 'Operation failed', 'error');
    }
  } catch (err) {
    showToast('Failed to submit hotel to API', 'error');
  }
}

async function deleteAdminHotel(id) {
  if (confirm('Are you sure you want to delete this hotel from database?')) {
    try {
      const response = await fetch(`${API_URL}${id}/`, {
        method: 'DELETE'
      });

      if (response.ok) {
        showToast('Hotel deleted successfully', 'success');
        loadAdminHotels();
        loadHotels();
      } else {
        showToast('Could not delete hotel', 'error');
      }
    } catch (err) {
      showToast('Error communicating deletion requests', 'error');
    }
  }
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  const icon = type === 'success' ? 'bi-check-circle-fill text-success' : 'bi-exclamation-circle-fill text-danger';

  toast.innerHTML = `
    <i class="bi ${icon}"></i>
    <span>${message}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'fadeOut 0.3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}
