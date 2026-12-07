/* =====================================
   VORTEX GAMING - MAIN SYSTEM
===================================== */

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

const getStorage = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
};

let favorites = getStorage("vortex_favorites");
let history = getStorage("vortex_history");

/* MENU */

function openMenu() {
  if (!menu || !overlay) return;

  menu.classList.add("active");
  overlay.classList.add("active");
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
let totalGames = 0;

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

    const response = await fetch(API_URL + "?" + params.toString());

    if (!response.ok) {
      throw new Error("Erreur serveur : " + response.status);
    }

    const data = await response.json();

    if (!data.results) {
      throw new Error("Réponse API invalide");
    }

    totalGames = data.count || 0;

    if (reset) {
      gamesContainer.innerHTML = "";
    }

    if (data.results.length === 0 && reset) {
      gamesContainer.innerHTML = "<p>Aucun jeu trouvé.</p>";
    }

    data.results.forEach(game => {
      gamesContainer.appendChild(createGameCard(game));
    });

    countElement.textContent =
      totalGames.toLocaleString("fr-FR") + " jeux dans la base";

    loadMoreBtn.hidden =
      !data.next || data.results.length === 0;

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

/* GAME CARD */

function createGameCard(game) {
  const card = document.createElement("article");
  card.className = "game-card";

  const image = document.createElement("img");
  image.src = game.background_image || "";
  image.alt = game.name;
  image.loading = "lazy";

  image.onerror = () => {
    image.style.display = "none";
  };

  const title = document.createElement("h3");
  title.textContent = game.name;

  const details = document.createElement("p");
  details.textContent =
    "⭐ " + (game.rating || "N/A") +
    " | " + (game.released || "Date inconnue");

  const favoriteBtn = document.createElement("button");
  favoriteBtn.type = "button";
  favoriteBtn.className = "favorite-button";

  function updateFavoriteButton() {
    const isFavorite = favorites.some(item => item.id === game.id);

    favoriteBtn.textContent = isFavorite ? "♥ Favori" : "♡ Favoris";
    favoriteBtn.setAttribute("aria-pressed", String(isFavorite));
  }

  favoriteBtn.addEventListener("click", event => {
    event.stopPropagation();

    const exists = favorites.some(item => item.id === game.id);

    if (exists) {
      favorites = favorites.filter(item => item.id !== game.id);
    } else {
      favorites.unshift({
        id: game.id,
        name: game.name,
        image: game.background_image
      });
    }

    localStorage.setItem("vortex_favorites", JSON.stringify(favorites));
    updateFavoriteButton();
  });

  const detailsBtn = document.createElement("button");
  detailsBtn.type = "button";
  detailsBtn.className = "details-button";
  detailsBtn.textContent = "Voir le jeu";

  detailsBtn.addEventListener("click", () => {
    addToHistory(game);

    alert(
      game.name +
      "\n\nNote : " + (game.rating || "Non disponible") +
      "\nSortie : " + (game.released || "Inconnue") +
      "\n\nLes informations et disponibilités doivent être vérifiées auprès de l'éditeur."
    );
  });

  updateFavoriteButton();

  card.append(image, title, details, favoriteBtn, detailsBtn);

  return card;
}

/* FAVORITES */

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

/* MENU CATEGORIES */

const categoryLinks = menu?.querySelectorAll('a[href="#catalogue"]');

categoryLinks?.forEach(link => {
  link.addEventListener("click", () => {
    const text = link.textContent.toLowerCase();

    searchInput.value = "";
    currentSearch = "";
    currentGenre = "";
    genreSelect.value = "";

    if (text.includes("populaires")) {
      currentSort = "-rating";
    } else if (text.includes("nouveautés")) {
      currentSort = "-released";
    } else {
      currentSort = "-rating";
    }

    sortSelect.value = currentSort;

    fetchGames(true);
  });
});

/* START */

loadGenres();
fetchGames(true);
