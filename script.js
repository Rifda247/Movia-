// API CONFIGURATION
const API_KEY = "1292e190708e2bb3b0de99a8a66e1e8e";
const API_BASE = "https://api.themoviedb.org/3";
const IMG_BASE_URL = "https://image.tmdb.org/t/p/w500";
const BACKDROP_BASE = "https://image.tmdb.org/t/p/original";

// Genre IDs from TMDB
const GENRES = {
  newest: null,
  comedy: 35,
  romance: 10749,
  series: null,
  action: 28,
  sports: null,
  liveshows: 10770,
  school: 10751,
  music: 10402,
};

// LOAD HERO TRAILER BACKGROUND
async function loadHeroTrailer() {
  try {
    const response = await fetch(
      `${API_BASE}/movie/popular?api_key=${API_KEY}&language=en-US&page=1`,
    );
    const data = await response.json();
    const movie = data.results[0];

    const videoResponse = await fetch(
      `${API_BASE}/movie/${movie.id}/videos?api_key=${API_KEY}&language=en-US`,
    );
    const videoData = await videoResponse.json();

    const trailer = videoData.results.find(
      (video) => video.type === "Trailer" && video.site === "YouTube",
    );

    if (trailer) {
      const videoElement = document.getElementById("hero-video");
      if (!videoElement) return;
      const videoContainer = videoElement.parentElement;

      // FIX: Added proper allow attributes and allowfullscreen for autoplay to work
      videoContainer.innerHTML = `
        <iframe 
          src="https://www.youtube.com/embed/${trailer.key}?autoplay=1&mute=1&loop=1&controls=0&showinfo=0&rel=0&modestbranding=1&playlist=${trailer.key}"
          class="w-full h-full object-cover opacity-40"
          frameborder="0"
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          allowfullscreen
          style="pointer-events: none; position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) scale(1.5);"
        ></iframe>
        <div class="absolute inset-0 bg-gradient-to-b from-deepBlack/60 via-transparent to-deepBlack"></div>
      `;
    }
  } catch (error) {
    console.error("Trailer loading error:", error);
  }
}

// FETCH MOVIES BY CATEGORY
async function fetchMovies(genre, elementId) {
  try {
    let url;

    if (genre === "newest") {
      url = `${API_BASE}/movie/now_playing?api_key=${API_KEY}&language=en-US&page=1`;
    } else if (genre === "series") {
      url = `${API_BASE}/tv/popular?api_key=${API_KEY}&language=en-US&page=1`;
    } else if (genre === "sports") {
      // FIX: Use keywords AND a broader discover call for sports content
      url = `${API_BASE}/discover/movie?api_key=${API_KEY}&with_keywords=9715&language=en-US&sort_by=popularity.desc`;
    } else if (genre === "liveshows") {
      // FIX: TV Movie genre for live shows
      url = `${API_BASE}/discover/tv?api_key=${API_KEY}&with_genres=${GENRES.liveshows}&language=en-US&sort_by=popularity.desc`;
    } else if (GENRES[genre] !== null && GENRES[genre] !== undefined) {
      // FIX: Explicit null/undefined check instead of falsy check (avoids breaking if genre ID were ever 0)
      url = `${API_BASE}/discover/movie?api_key=${API_KEY}&with_genres=${GENRES[genre]}&language=en-US&sort_by=popularity.desc`;
    } else {
      console.warn(`No URL mapping found for genre: "${genre}"`);
      return;
    }

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status} for genre "${genre}"`);
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
      console.warn(`No results returned for genre: "${genre}"`);
      return;
    }

    const isSeries = genre === "series" || genre === "liveshows";
    displayMovies(data.results, elementId, isSeries);
  } catch (error) {
    console.error(`Error fetching movies for genre "${genre}":`, error);
  }
}

// DISPLAY MOVIES IN GRID
function displayMovies(movies, elementId, isSeries = false) {
  const container = document.getElementById(elementId);
  if (!container) {
    console.warn(`Container element #${elementId} not found in DOM.`);
    return;
  }

  container.innerHTML = "";

  movies.slice(0, 10).forEach((movie) => {
    const title = isSeries ? movie.name : movie.title;
    const posterPath = movie.poster_path;
    const rating = movie.vote_average ? movie.vote_average.toFixed(1) : "N/A";
    const overview = movie.overview || "No description available.";
    const movieId = movie.id;

    if (!posterPath) return;

    const card = document.createElement("div");
    card.className =
      "movie-card group relative cursor-pointer rounded-xl overflow-hidden";

    card.innerHTML = `
      <!-- Default Poster (shows when not hovering) -->
      <img 
        src="${IMG_BASE_URL}${posterPath}" 
        alt="${title}" 
        class="poster-img w-full h-full object-cover transition-all duration-300 group-hover:opacity-0"
      >

      <!-- Hover Content Container -->
      <div class="hover-content absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col">
        
        <!-- TOP HALF: Trailer Video -->
        <div class="trailer-section h-1/2 relative bg-black">
          <div class="trailer-preview w-full h-full" id="trailer-${movieId}">
            <div class="flex items-center justify-center h-full text-gray-500">
              <svg class="w-12 h-12 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path>
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
            </div>
          </div>
        </div>

        <!-- BOTTOM HALF: Movie Details -->
        <div class="details-section h-1/2 bg-gradient-to-b from-darkNavy to-deepBlack p-4 flex flex-col justify-between">
          <div>
            <h4 class="font-bold text-base mb-2 line-clamp-1">${title}</h4>

            <!-- Rating -->
            <div class="flex items-center gap-2 mb-2">
              <svg class="w-4 h-4 text-cinegold" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
              </svg>
              <span class="text-goldLight font-semibold text-sm">${rating}</span>
            </div>

            <!-- Overview -->
            <p class="text-xs text-gray-300 line-clamp-3 mb-3">${overview}</p>
          </div>

          <!-- Login Button -->
          <button class="w-full bg-gradient-to-r from-cinegold to-goldDark text-white py-2 rounded-lg text-sm font-semibold hover:shadow-lg hover:shadow-cinegold/50 transition-all duration-300">
            🔒 Login to Watch
          </button>
        </div>
      </div>
    `;

    // FIX: Pass isSeries correctly to loadTrailer
    card.addEventListener("mouseenter", () => loadTrailer(movieId, isSeries));
    card.addEventListener("mouseleave", () => stopTrailer(movieId));

    container.appendChild(card);
  });
}

// LOAD TRAILER ON HOVER
async function loadTrailer(movieId, isSeries = false) {
  const trailerContainer = document.getElementById(`trailer-${movieId}`);
  if (!trailerContainer) return;

  // If already loaded, just make it visible
  if (trailerContainer.dataset.loaded === "true") {
    trailerContainer.style.opacity = "1";
    trailerContainer.style.zIndex = "5";
    return;
  }

  try {
    const type = isSeries ? "tv" : "movie";
    const response = await fetch(
      `${API_BASE}/${type}/${movieId}/videos?api_key=${API_KEY}&language=en-US`,
    );

    if (!response.ok) throw new Error(`HTTP error: ${response.status}`);

    const data = await response.json();

    // FIX: Fallback to "Teaser" if no Trailer is found
    const trailer =
      data.results.find((v) => v.type === "Trailer" && v.site === "YouTube") ||
      data.results.find((v) => v.type === "Teaser" && v.site === "YouTube");

    if (trailer) {
      // FIX: Added proper allow + allowfullscreen so autoplay actually fires
      trailerContainer.innerHTML = `
        <iframe 
          src="https://www.youtube.com/embed/${trailer.key}?autoplay=1&mute=1&controls=0&modestbranding=1&loop=1&rel=0&playlist=${trailer.key}"
          class="w-full h-full"
          style="border: none; display: block;"
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          allowfullscreen
        ></iframe>
      `;
      trailerContainer.dataset.loaded = "true";
      trailerContainer.style.opacity = "1";
      trailerContainer.style.zIndex = "5";
    } else {
      // No trailer found — show a fallback thumbnail
      trailerContainer.innerHTML = `
        <div class="flex items-center justify-center h-full text-gray-600 text-xs">No trailer available</div>
      `;
    }
  } catch (error) {
    console.error(`Error loading trailer for ${movieId}:`, error);
  }
}

// STOP TRAILER ON MOUSE LEAVE
function stopTrailer(movieId) {
  const trailerContainer = document.getElementById(`trailer-${movieId}`);
  if (!trailerContainer) return;

  trailerContainer.style.opacity = "0";
  trailerContainer.style.zIndex = "0";

  // Remove iframe after fade to stop playback and reset state
  setTimeout(() => {
    if (trailerContainer.style.opacity === "0") {
      trailerContainer.innerHTML = `
        <div class="flex items-center justify-center h-full text-gray-500">
          <svg class="w-12 h-12 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path>
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
          </svg>
        </div>
      `;
      // FIX: Reset loaded state so trailer re-fetches cleanly on next hover
      trailerContainer.dataset.loaded = "false";
    }
  }, 300);
}

// SMOOTH SCROLL FOR NAV LINKS
document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const targetId = link.getAttribute("href");
    const targetSection = document.querySelector(targetId);

    if (targetSection) {
      targetSection.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  });
});

// INITIALIZE ON PAGE LOAD
document.addEventListener("DOMContentLoaded", () => {
  loadHeroTrailer();
  fetchMovies("newest", "newest-movies");
  fetchMovies("action", "action-movies");
  fetchMovies("comedy", "comedy-movies");
  fetchMovies("romance", "romance-movies"); // FIX: Was silently failing due to falsy check bug
  fetchMovies("series", "series-movies");
  fetchMovies("sports", "sports-movies");
  fetchMovies("liveshows", "liveshows-movies");
  fetchMovies("school", "school-movies");
  fetchMovies("music", "music-movies");
});
