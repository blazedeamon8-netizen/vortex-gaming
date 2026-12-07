/* =========================================
   VORTEX GAMING - GAMEVERSE SYSTEM
========================================= */

const API_URL = "https://vortex-gaming-api.blazedeamon8.workers.dev/";

/* ELEMENTS */

const menuBtn = document.getElementById("vortexMenuBtn");
const menu = document.getElementById("vortexMenu");
const overlay = document.getElementById("vortexOverlay");
const closeBtn = document.getElementById("vortexClose");

const gamesContainer = document.getElementById("games");
const searchInput = document.getElementById("search");
const genreSelect = document.getElementById("genre");
const sortSelect = document.getElementById("sort");
const loadMoreBtn = document.getElementById("load-more");
const countElement = document.getElementById("game-count");
const messageElement = document.getElementById("message");

/* STORAGE */

function readStorage(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
}

let favorites = readStorage("vortex_favorites");
let history = readStorage("vortex_history");

/* MENU */

function openMenu() {
  menu?.classList.add("active");
  overlay?.classList.add("active");
  document.body.classList.add("menu-open");
  menuBtn?.setAttribute("aria-expanded", "true");
}

function closeMenu() {
  menu?.classList.remove("active");
  overlay?.classList.remove("active");
  document.body.classList.remove("menu-open");
  menuBtn?.setAttribute("aria-expanded", "false");
}

menuBtn?.addEventListener("click", openMenu);
closeBtn?.addEventListener("click", closeMenu);
overlay?.addEventListener("click", closeMenu);

document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeMenu();
});

menu?.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", closeMenu);
});

/* CATALOGUE */

let currentPage = 1;
let currentSearch = "";
let currentGenre = "";
let currentSort = "-rating";
let loading = false;

const PAGE_SIZE = 20;

async function fetchGames(reset = false) {
  if (loading) return;

  loading = true;

  if (reset) {
    currentPage = 1;
    gamesContainer.innerHTML = "<p>Chargement des jeux...</p>";
  }

  messageElement.textContent = "";
  loadMoreBtn.hidden = true;

  try {
    const params = new URLSearchParams({
      page: currentPage,
      page_size: PAGE_SIZE,
      ordering: currentSort
    });

    if (currentSearch) params.set("search", currentSearch);
    if (currentGenre) params.set("genres", currentGenre);

    const response = await fetch(API_URL + "?" + params);

    if (!response.ok) {
      throw new Error("Erreur API : " + response.status);
    }

    const data = await response.json();

    if (!Array.isArray(data.results)) {
      throw new Error("Données invalides");
    }

    if (reset) gamesContainer.innerHTML = "";

    if (data.results.length === 0 && reset) {
      gamesContainer.innerHTML = "<p>Aucun jeu trouvé.</p>";
    }

    data.results.forEach(game => {
      gamesContainer.appendChild(createGameCard(game));
    });

    countElement.textContent =
      (data.count || 0).toLocaleString("fr-FR") + " jeux dans la base";

    loadMoreBtn.hidden = !data.next;
    currentPage++;

  } catch (error) {
    console.error(error);
    messageElement.textContent =
      "Impossible de charger les jeux. Vérifie ta connexion.";

    if (reset) {
      gamesContainer.innerHTML =
        "<p>Le catalogue est momentanément indisponible.</p>";
    }
  } finally {
    loading = false;
  }
}

/* FAVORITES */

function isFavorite(id) {
  return favorites.some(game => game.id === id);
}

function toggleFavorite(game, button) {
  if (isFavorite(game.id)) {
    favorites = favorites.filter(item => item.id !== game.id);
  } else {
    favorites.unshift({
      id: game.id,
      name: game.name,
      image: game.background_image
    });
  }

  localStorage.setItem("vortex_favorites", JSON.stringify(favorites));

  button.textContent = isFavorite(game.id) ? "♥ Favori" : "♡ Favoris";
}

/* HISTORY */

function addToHistory(game) {
  history = history.filter(item => item.id !== game.id);

  history.unshift({
    id: game.id,
    name: game.name,
    image: game.background_image,
    date: new Date().toLocaleDateString("fr-FR")
  });

  history = history.slice(0, 100);

  localStorage.setItem("vortex_history", JSON.stringify(history));
}

/* GAME DETAILS */

async function showGameDetails(game) {
  addToHistory(game);

  let details = game;

  try {
    const response = await fetch(API_URL + game.id);

    if (response.ok) {
      const data = await response.json();

      if (data.id) details = data;
    }
  } catch (error) {
    console.warn("Détails supplémentaires indisponibles.");
  }

  const modal = document.createElement("div");
  modal.className = "game-modal";

  const platforms = (details.platforms || [])
    .map(item => item.platform?.name)
    .filter(Boolean)
    .join(", ");

  const genres = (details.genres || [])
    .map(item => item.name)
    .filter(Boolean)
    .join(", ");

  const website = details.website || "";

  modal.innerHTML = `
    <div class="game-modal-content">
      <button class="modal-close" aria-label="Fermer">✕</button>

      <img class="modal-cover" src="${escapeHTML(details.background_image || "")}" alt="">

      <div class="modal-information">
        <p class="eyebrow">VORTEX GAMEVERSE</p>
        <h2>${escapeHTML(details.name || "Jeu vidéo")}</h2>

        <div class="modal-stats">
          <span>⭐ ${escapeHTML(String(details.rating || "N/A"))}</span>
          <span>📅 ${escapeHTML(details.released || "Inconnue")}</span>
        </div>

        <p><strong>Genres :</strong> ${escapeHTML(genres || "Non renseignés")}</p>
        <p><strong>Plateformes :</strong> ${escapeHTML(platforms || "Non renseignées")}</p>

        <p class="modal-description">
          ${escapeHTML(stripHTML(details.description_raw || "Aucune description disponible."))}
        </p>

        <button class="modal-favorite vortex-button">
          ${isFavorite(game.id) ? "♥ Retirer des favoris" : "♡ Ajouter aux favoris"}
        </button>

        ${website ? `
          <a class="modal-website" href="${safeURL(website)}"
             target="_blank" rel="noopener noreferrer">
             Site officiel du jeu ↗
          </a>
        ` : ""}
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  const close = () => modal.remove();

  modal.querySelector(".modal-close").addEventListener("click", close);

  modal.addEventListener("click", event => {
    if (event.target === modal) close();
  });

  modal.querySelector(".modal-favorite").addEventListener("click", event => {
    toggleFavorite(game, event.currentTarget);

    event.currentTarget.textContent =
      isFavorite(game.id) ? "♥ Retirer des favoris" : "♡ Ajouter aux favoris";
  });

  document.addEventListener("keydown", function escapeModal(event) {
    if (event.key === "Escape") {
      close();
      document.removeEventListener("keydown", escapeModal);
    }
  });
}

/* SECURITY HELPERS */

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function stripHTML(value) {
  const element = document.createElement("div");
  element.textContent = value;
  return element.textContent;
}

function safeURL(value) {
  try {
    const url = new URL(value);

    if (url.protocol === "https:" || url.protocol === "http:") {
      return escapeHTML(url.href);
    }
  } catch {}

  return "#";
}

/* GAME CARDS */

function createGameCard(game) {
  const card = document.createElement("article");
  card.className = "game-card";

  const image = document.createElement("img");
  image.src = game.background_image || "";
  image.alt = game.name || "Jeu vidéo";
  image.loading = "lazy";

  image.onerror = () => image.style.display = "none";

  const title = document.createElement("h3");
  title.textContent = game.name;

  const details = document.createElement("p");
  details.textContent =
    "⭐ " + (game.rating || "N/A") +
    " | " + (game.released || "Date inconnue");

  const favoriteBtn = document.createElement("button");
  favoriteBtn.className = "favorite-button";
  favoriteBtn.textContent =
    isFavorite(game.id) ? "♥ Favori" : "♡ Favoris";

  favoriteBtn.addEventListener("click", () => {
    toggleFavorite(game, favoriteBtn);
  });

  const detailsBtn = document.createElement("button");
  detailsBtn.className = "details-button";
  detailsBtn.textContent = "Voir le jeu";

  detailsBtn.addEventListener("click", () => {
    showGameDetails(game);
  });

  card.append(image, title, details, favoriteBtn, detailsBtn);

  return card;
}

/* GENRES */

async function loadGenres() {
  try {
    const response = await fetch(API_URL + "genres");

    if (!response.ok) return;

    const data = await response.json();

    (data.results || []).forEach(genre => {
      const option = document.createElement("option");
      option.value = genre.slug;
      option.textContent = genre.name;
      genreSelect.appendChild(option);
    });
  } catch (error) {
    console.error("Genres indisponibles", error);
  }
}

/* SEARCH */

let searchTimer;

searchInput?.addEventListener("input", () => {
  clearTimeout(searchTimer);

  searchTimer = setTimeout(() => {
    currentSearch = searchInput.value.trim();
    fetchGames(true);
  }, 450);
});

/* FILTERS */

genreSelect?.addEventListener("change", () => {
  currentGenre = genreSelect.value;
  fetchGames(true);
});

sortSelect?.addEventListener("change", () => {
  currentSort = sortSelect.value;
  fetchGames(true);
});

loadMoreBtn?.addEventListener("click", () => {
  fetchGames(false);
});

/* START */

loadGenres();
fetchGames(true);
