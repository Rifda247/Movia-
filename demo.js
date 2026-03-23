// ── CONFIG ──
const API_KEY = "b9bd48a6"; // OMDB free key
const BASE = `https://www.omdbapi.com/?apikey=${API_KEY}`;

// ── STATE ──
let favorites = JSON.parse(localStorage.getItem("movia_favorites") || "{}");
let currentMovie = null;
let searchTimeout = null;
let currentTab = "home";

// ── CURSOR ──
const cur = document.getElementById("cursor");
const ring = document.getElementById("cursorRing");
document.addEventListener("mousemove", (e) => {
  cur.style.left = e.clientX + "px";
  cur.style.top = e.clientY + "px";
  setTimeout(() => {
    ring.style.left = e.clientX + "px";
    ring.style.top = e.clientY + "px";
  }, 80);
});

// ── CINEMA SEATS ──
(function buildSeats() {
  const container = document.getElementById("seatsVisual");
  const rows = [
    { count: 8, offset: 0 },
    { count: 11, offset: 1 },
    { count: 14, offset: 2 },
    { count: 16, offset: 3 },
    { count: 18, offset: 4 },
    { count: 20, offset: 5 },
  ];
  rows.forEach((r, ri) => {
    const row = document.createElement("div");
    row.className = "seat-row";
    for (let i = 0; i < r.count; i++) {
      const seat = document.createElement("div");
      seat.className = "seat" + (Math.random() > 0.7 ? " lit" : "");
      row.appendChild(seat);
    }
    container.appendChild(row);
  });
})();

// ── SEARCH ──
const searchInput = document.getElementById("searchInput");
const suggestions = document.getElementById("suggestions");

searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    suggestions.classList.remove("show");
    doSearch();
  }
});

searchInput.addEventListener("input", () => {
  clearTimeout(searchTimeout);
  const q = searchInput.value.trim();
  if (q.length < 2) {
    suggestions.classList.remove("show");
    return;
  }
  searchTimeout = setTimeout(() => fetchSuggestions(q), 300);
});

document.addEventListener("click", (e) => {
  if (!e.target.closest(".search-wrap")) suggestions.classList.remove("show");
});

async function fetchSuggestions(q) {
  try {
    const res = await fetch(`${BASE}&s=${encodeURIComponent(q)}&type=movie`);
    const data = await res.json();
    if (data.Search) {
      renderSuggestions(data.Search.slice(0, 5));
    } else {
      suggestions.classList.remove("show");
    }
  } catch {}
}

function renderSuggestions(items) {
  suggestions.innerHTML = items
    .map(
      (m) => `
    <div class="sug-item" onclick="openMovieById('${m.imdbID}')">
      ${
        m.Poster && m.Poster !== "N/A"
          ? `<img class="sug-poster" src="${m.Poster}" alt="" loading="lazy">`
          : `<div class="sug-poster" style="display:flex;align-items:center;justify-content:center;font-size:1.2rem;">🎬</div>`
      }
      <div class="sug-info">
        <div class="sug-title">${m.Title}</div>
        <div class="sug-year">${m.Year}</div>
      </div>
    </div>
  `,
    )
    .join("");
  suggestions.classList.add("show");
}

async function doSearch() {
  const q = searchInput.value.trim();
  if (!q) return;
  suggestions.classList.remove("show");

  // scroll to results
  document.getElementById("hero").scrollIntoView({ behavior: "smooth" });
  setTimeout(() => {
    document
      .getElementById("homeSection")
      .scrollIntoView({ behavior: "smooth" });
  }, 300);

  showLoader(true);
  document.getElementById("featuredArea").style.display = "none";
  document.getElementById("resultsArea").style.display = "none";

  if (currentTab !== "home") switchTab("home");

  try {
    const res = await fetch(`${BASE}&s=${encodeURIComponent(q)}&type=movie`);
    const data = await res.json();
    showLoader(false);
    document.getElementById("resultsArea").style.display = "block";
    document.getElementById("resultsQuery").innerHTML =
      `Showing results for <strong>"${q}"</strong>`;

    if (data.Search) {
      renderGrid(data.Search, "resultsGrid");
    } else {
      document.getElementById("resultsGrid").innerHTML = `
        <div class="empty-state" style="grid-column:1/-1">
          <div class="empty-icon">🎭</div>
          <div class="empty-title">No films found</div>
          <div class="empty-sub">Try a different title or check the spelling</div>
        </div>`;
    }
  } catch {
    showLoader(false);
    document.getElementById("resultsGrid").innerHTML =
      `<div class="empty-state" style="grid-column:1/-1"><div class="empty-title">Something went wrong</div></div>`;
  }
}

// ── GRID RENDER ──
function renderGrid(movies, gridId) {
  const grid = document.getElementById(gridId);
  grid.innerHTML = movies
    .map((m, i) => {
      const isFav = !!favorites[m.imdbID];
      const poster = m.Poster && m.Poster !== "N/A" ? m.Poster : null;
      return `
    <div class="movie-card card-anim" style="animation-delay:${i * 0.05}s" onclick="openMovieById('${m.imdbID}')">
      ${
        poster
          ? `<img src="${poster}" alt="${m.Title}" loading="lazy">`
          : `<div class="no-poster">🎬<span>No Poster</span></div>`
      }
      <div class="card-overlay">
        <div class="card-title">${m.Title}</div>
        <div class="card-meta">
          <div class="card-year">${m.Year}</div>
          <div class="card-type">${m.Type || "Movie"}</div>
        </div>
      </div>
      <div class="card-actions">
        <button class="card-btn btn-fav ${isFav ? "active" : ""}" id="fav-${m.imdbID}"
          onclick="event.stopPropagation(); quickToggleFav('${m.imdbID}', '${escQ(m.Title)}', '${escQ(m.Year)}', '${escQ(poster || "")}')">
          ${isFav ? "♥" : "♡"}
        </button>
        <button class="card-btn btn-view" onclick="event.stopPropagation(); openMovieById('${m.imdbID}')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
        </button>
      </div>
    </div>`;
    })
    .join("");
}

function escQ(s) {
  return (s || "").replace(/'/g, "\\'").replace(/"/g, "&quot;");
}

// ── FEATURED ──
const FEATURED = [
  "Inception",
  "Interstellar",
  "The Dark Knight",
  "Parasite",
  "La La Land",
  "Pulp Fiction",
  "The Godfather",
  "Fight Club",
];
async function loadFeatured() {
  const results = await Promise.all(
    FEATURED.slice(0, 8).map((t) =>
      fetch(`${BASE}&t=${encodeURIComponent(t)}`)
        .then((r) => r.json())
        .catch(() => null),
    ),
  );
  const valid = results
    .filter((m) => m && m.Response === "True")
    .map((m) => ({
      imdbID: m.imdbID,
      Title: m.Title,
      Year: m.Year,
      Poster: m.Poster,
      Type: m.Type,
    }));
  renderGrid(valid, "featuredGrid");
}
loadFeatured();

// ── MOVIE DETAIL MODAL ──
async function openMovieById(id) {
  suggestions.classList.remove("show");
  try {
    const res = await fetch(`${BASE}&i=${id}&plot=full`);
    const m = await res.json();
    if (m.Response !== "True") return;
    currentMovie = m;
    openModal(m);
  } catch {}
}

function openModal(m) {
  const poster =
    m.Poster && m.Poster !== "N/A"
      ? m.Poster
      : "https://via.placeholder.com/300x450/111/D4AF37?text=No+Poster";
  const isFav = !!favorites[m.imdbID];

  document.getElementById("modalBackdrop").src = poster;
  document.getElementById("modalPoster").src = poster;
  document.getElementById("modalTitle").textContent = m.Title;
  document.getElementById("modalGenre").textContent = m.Genre || "";
  document.getElementById("modalRatingVal").textContent =
    m.imdbRating && m.imdbRating !== "N/A" ? m.imdbRating + "/10" : "N/A";
  document.getElementById("modalPlot").textContent =
    m.Plot && m.Plot !== "N/A" ? m.Plot : "No synopsis available.";

  // Tags
  const tagData = [m.Genre, m.Rated, m.Language].filter(
    (t) => t && t !== "N/A",
  );
  document.getElementById("modalTags").innerHTML = tagData
    .flatMap((t) => t.split(",").map((x) => x.trim()))
    .map((t) => `<div class="modal-tag">${t}</div>`)
    .join("");

  // Stats
  const stats = [
    ["Director", m.Director],
    ["Cast", m.Actors],
    ["Released", m.Year],
    ["Runtime", m.Runtime],
    ["Awards", m.Awards],
    ["Box Office", m.BoxOffice],
  ].filter(([_, v]) => v && v !== "N/A");
  document.getElementById("modalGrid").innerHTML = stats
    .map(
      ([l, v]) => `
    <div class="modal-stat"><label>${l}</label><value>${v}</value></div>
  `,
    )
    .join("");

  // Fav button
  const favBtn = document.getElementById("modalFavBtn");
  favBtn.textContent = isFav
    ? "♥ Remove from Favourites"
    : "♥ Add to Favourites";
  favBtn.style.background = isFav ? "rgba(212,175,55,0.2)" : "";
  favBtn.style.color = isFav ? "var(--gold)" : "";
  favBtn.style.border = isFav ? "1px solid var(--gold)" : "";

  document.getElementById("modal").classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeModal(e) {
  if (
    e.target === document.getElementById("modal") &&
    !document.getElementById("modalInner").contains(e.target)
  )
    closeModalBtn();
}
function closeModalBtn() {
  document.getElementById("modal").classList.remove("open");
  document.body.style.overflow = "";
}

// ── FAVOURITES ──
function quickToggleFav(id, title, year, poster) {
  const btn = document.getElementById(`fav-${id}`);
  if (favorites[id]) {
    delete favorites[id];
    if (btn) {
      btn.classList.remove("active");
      btn.textContent = "♡";
    }
    showToast("Removed from favourites");
  } else {
    favorites[id] = {
      imdbID: id,
      Title: title,
      Year: year,
      Poster: poster,
    };
    if (btn) {
      btn.classList.add("active");
      btn.textContent = "♥";
    }
    showToast("Added to favourites");
  }
  saveFavs();
  updateFavBadge();
}

function toggleFavFromModal() {
  if (!currentMovie) return;
  const m = currentMovie;
  const isFav = !!favorites[m.imdbID];
  if (isFav) {
    delete favorites[m.imdbID];
    showToast("Removed from favourites");
  } else {
    favorites[m.imdbID] = {
      imdbID: m.imdbID,
      Title: m.Title,
      Year: m.Year,
      Poster: m.Poster && m.Poster !== "N/A" ? m.Poster : "",
    };
    showToast("Added to favourites ♥");
  }
  saveFavs();
  updateFavBadge();

  const favBtn = document.getElementById("modalFavBtn");
  const nowFav = !!favorites[m.imdbID];
  favBtn.textContent = nowFav
    ? "♥ Remove from Favourites"
    : "♥ Add to Favourites";
  favBtn.style.background = nowFav ? "rgba(212,175,55,0.2)" : "";
  favBtn.style.color = nowFav ? "var(--gold)" : "";
  favBtn.style.border = nowFav ? "1px solid var(--gold)" : "";

  const cardBtn = document.getElementById(`fav-${m.imdbID}`);
  if (cardBtn) {
    cardBtn.classList.toggle("active", nowFav);
    cardBtn.textContent = nowFav ? "♥" : "♡";
  }

  if (currentTab === "favs") renderFavs();
}

function saveFavs() {
  localStorage.setItem("movia_favorites", JSON.stringify(favorites));
}

function renderFavs() {
  const list = Object.values(favorites);
  document.getElementById("favCount").textContent = list.length;
  const grid = document.getElementById("favGrid");
  if (!list.length) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="empty-icon">🎬</div>
        <div class="empty-title">No films saved yet</div>
        <div class="empty-sub">Discover movies and add them to your collection</div>
      </div>`;
    return;
  }
  renderGrid(list, "favGrid");
}

function updateFavBadge() {
  const count = Object.keys(favorites).length;
  const badges = document.querySelectorAll(".fav-badge");
  badges.forEach((b) => {
    b.textContent = count;
    b.classList.toggle("show", count > 0);
  });
}
updateFavBadge();

// ── TABS ──
function switchTab(tab) {
  currentTab = tab;
  const home = document.getElementById("homeSection");
  const favs = document.getElementById("favSection");
  const navD = document.getElementById("navDiscover");
  const navF = document.getElementById("navFavs");
  const mobD = document.getElementById("mobileDiscover");
  const mobF = document.getElementById("mobileFavs");

  if (tab === "home") {
    home.classList.remove("hidden");
    favs.classList.remove("active");
    navD.classList.add("active");
    navF.classList.remove("active");
    mobD.classList.add("active");
    mobF.classList.remove("active");
  } else {
    home.classList.add("hidden");
    favs.classList.add("active");
    navD.classList.remove("active");
    navF.classList.add("active");
    mobD.classList.remove("active");
    mobF.classList.add("active");
    renderFavs();
  }
}

// ── LOADER ──
function showLoader(show) {
  const el = document.getElementById("loader");
  el.classList.toggle("show", show);
}

// ── TOAST ──
let toastTimeout;
function showToast(msg) {
  const t = document.getElementById("toast");
  document.getElementById("toastMsg").textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => t.classList.remove("show"), 2800);
}
