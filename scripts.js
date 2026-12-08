/* =========================================
   VORTEX GAMING - GAMEVERSE SYSTEM
   VERSION 4.0
   PLAYER + XP + CLOUD DATABASE
========================================= */

const API_URL = "https://vortex-gaming-api.blazedeamon8.workers.dev/";

/* =========================================
   ELEMENTS
========================================= */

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

/* =========================================
   STORAGE
========================================= */

function readStorage(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

let favorites = readStorage("vortex_favorites");
let history = readStorage("vortex_history");

/* =========================================
   PLAYER IDENTITY
========================================= */

const PLAYER_TOKEN_KEY = "vortex_player_token";

function getPlayerToken() {
  let token = localStorage.getItem(PLAYER_TOKEN_KEY);

  if (!token) {
    token = crypto.randomUUID().replace(/-/g, "");
    localStorage.setItem(PLAYER_TOKEN_KEY, token);
  }

  return token;
}

const PLAYER_TOKEN = getPlayerToken();

let currentPlayer = null;

function getLocalProfile() {
  try {
    return JSON.parse(localStorage.getItem("vortex_profile")) || {};
  } catch {
    return {};
  }
}

function getPlayerUsername() {
  const profile = getLocalProfile();

  const savedName =
    profile.username ||
    profile.name ||
    profile.pseudo ||
    "";

  const validName = String(savedName).trim();

  if (/^[a-zA-Z0-9_-]{3,20}$/.test(validName)) {
    return validName;
  }

  return "Joueur" + PLAYER_TOKEN.slice(0, 6);
}

async function playerAPI(data) {
  const response = await fetch(API_URL + "player", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      ...data,
      token: PLAYER_TOKEN
    })
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Erreur du serveur");
  }

  return result;
}

/* =========================================
   PLAYER SYNCHRONIZATION
========================================= */

async function syncPlayer() {
  try {
    const profile = getLocalProfile();

    const result = await playerAPI({
      username: getPlayerUsername(),
      bio: String(profile.bio || "").slice(0, 300)
    });

    if (result.success && result.player) {
      currentPlayer = result.player;

      xpData.xp = Number(currentPlayer.xp) || 0;

      saveXP();

      console.log("VORTEX PLAYER :", currentPlayer);
    }

  } catch (error) {
    console.error("Synchronisation du joueur :", error);
  }
}

/* =========================================
   XP SYSTEM
========================================= */

const XP_KEY = "vortex_player_xp";

function getXPData() {
  try {
    const data = JSON.parse(localStorage.getItem(XP_KEY));

    return {
      xp: Math.max(0, Number(data?.xp) || 0),
      claimedViews: Array.isArray(data?.claimedViews)
        ? data.claimedViews : [],
      claimedFavorites: Array.isArray(data?.claimedFavorites)
        ? data.claimedFavorites : []
    };

  } catch {
    return {
      xp: 0,
      claimedViews: [],
      claimedFavorites: []
    };
  }
}

let xpData = getXPData();

function getPlayerLevel() {
  return Math.floor(xpData.xp / 100) + 1;
}

function getLevelProgress() {
  return xpData.xp % 100;
}

function saveXP() {
  try {
    localStorage.setItem(XP_KEY, JSON.stringify(xpData));
  } catch (error) {
    console.error("Sauvegarde XP impossible.");
  }

  updateXPDisplay();
}

function updateXPDisplay() {
  const level = getPlayerLevel();

  let levelElement = document.getElementById("menuPlayerLevel");

  if (!levelElement && menu) {
    levelElement = document.createElement("p");

    levelElement.id = "menuPlayerLevel";
    levelElement.className = "vortex-player-level";

    const stats = document.getElementById("menuPlayerStats");

    if (stats) {
      stats.insertAdjacentElement("afterend", levelElement);
    } else {
      menu.appendChild(levelElement);
    }
  }

  if (levelElement) {
    levelElement.textContent =
      "🏆 Niveau " + level + " • " + xpData.xp + " XP";
  }
}

function showXPNotification(amount, reason) {
  let notification = document.getElementById("vortexXPNotification");

  if (!notification) {
    notification = document.createElement("div");

    notification.id = "vortexXPNotification";

    Object.assign(notification.style, {
      position: "fixed",
      bottom: "25px",
      right: "20px",
      zIndex: "99999",
      background: "linear-gradient(120deg,#713cff,#007cff)",
      color: "white",
      padding: "15px 22px",
      borderRadius: "12px",
      fontWeight: "bold",
      boxShadow: "0 5px 25px #0008",
      transition: "opacity .3s",
      opacity: "0"
    });

    document.body.appendChild(notification);
  }

  notification.textContent = "+" + amount + " XP • " + reason;
  notification.style.opacity = "1";

  clearTimeout(notification.timer);

  notification.timer = setTimeout(() => {
    notification.style.opacity = "0";
  }, 2500);
}

function updatePlayerXP(player) {
  if (!player) return;

  const previousLevel = getPlayerLevel();

  currentPlayer = player;

  xpData.xp = Math.max(0, Number(player.xp) || 0);

  saveXP();

  const newLevel = getPlayerLevel();

  if (newLevel > previousLevel) {
    setTimeout(() => {
      alert(
        "🏆 FÉLICITATIONS ! Tu passes au niveau " +
        newLevel + " !"
      );
    }, 500);
  }
}

/* =========================================
   SERVER XP REWARDS
========================================= */

async function claimXP(game, action) {
  try {
    const response = await fetch(API_URL + "claim", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        token: PLAYER_TOKEN,
        game_id: String(game.id),
        action: action
      })
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Récompense impossible");
    }

    if (result.already_claimed) {
      console.log("XP déjà obtenu pour ce jeu.");
      return;
    }

    if (result.success && result.player) {
      updatePlayerXP(result.player);

      showXPNotification(
        result.points,
        action === "view" ? "Jeu découvert" : "Nouveau favori"
      );
    }

  } catch (error) {
    console.error("VORTEX XP :", error);
  }
}

function awardGameView(game) {
  claimXP(game, "view");
}

function awardFavorite(game) {
  claimXP(game, "favorite");
}

updateXPDisplay();

/* =========================================
   MENU
========================================= */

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

/* =========================================
   CATALOGUE
========================================= */

let currentPage = 1;
let currentSearch = "";
let currentGenre = "";
let currentSort = "-rating";
let loading = false;
let requestNumber = 0;

const PAGE_SIZE = 20;

async function fetchGames(reset = false) {
  if (!gamesContainer || loading) return;

  loading = true;

  const thisRequest = ++requestNumber;

  if (reset) {
    currentPage = 1;
    gamesContainer.innerHTML = "<p>Chargement des jeux...</p>";
  }

  if (messageElement) messageElement.textContent = "";

  if (loadMoreBtn) loadMoreBtn.hidden = true;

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
      throw new Error("Format de données invalide.");
    }

    if (thisRequest !== requestNumber) return;

    if (reset) gamesContainer.innerHTML = "";

    if (data.results.length === 0 && reset) {
      gamesContainer.innerHTML = "<p>Aucun jeu trouvé.</p>";
    }

    data.results.forEach(game => {
      gamesContainer.appendChild(createGameCard(game));
    });

    if (countElement) {
      countElement.textContent =
        (data.count || 0).toLocaleString("fr-FR") +
        " jeux dans la base";
    }

    if (loadMoreBtn) {
      loadMoreBtn.hidden = !data.next;
    }

    currentPage++;

  } catch (error) {
    console.error("VORTEX CATALOGUE :", error);

    if (messageElement) {
      messageElement.textContent =
        "Impossible de charger les jeux. Vérifie ta connexion.";
    }

    if (reset) {
      gamesContainer.innerHTML =
        "<p>Le catalogue est momentanément indisponible.</p>";
    }

  } finally {
    loading = false;
  }
}

/* =========================================
   FAVORITES
========================================= */

function isFavorite(id) {
  return favorites.some(game => String(game.id) === String(id));
}

function saveFavorites() {
  localStorage.setItem(
    "vortex_favorites",
    JSON.stringify(favorites)
  );
}

function toggleFavorite(game, button) {
  if (isFavorite(game.id)) {

    favorites = favorites.filter(
      item => String(item.id) !== String(game.id)
    );

  } else {

    favorites.unshift({
      id: game.id,
      name: game.name,
      image: game.background_image
    });

    awardFavorite(game);
  }

  saveFavorites();

  if (button) {
    button.textContent = isFavorite(game.id)
      ? "♥ Favori"
      : "♡ Favoris";
  }
}

/* =========================================
   HISTORY
========================================= */

function addToHistory(game) {
  history = history.filter(
    item => String(item.id) !== String(game.id)
  );

  history.unshift({
    id: game.id,
    name: game.name,
    image: game.background_image,
    date: new Date().toLocaleDateString("fr-FR")
  });

  history = history.slice(0, 100);

  localStorage.setItem(
    "vortex_history",
    JSON.stringify(history)
  );

  awardGameView(game);
}

/* =========================================
   GAME DETAILS
========================================= */

async function showGameDetails(game) {
  addToHistory(game);

  const modal = document.createElement("div");

  modal.className = "game-modal";

  modal.innerHTML = `
    <div class="game-modal-content">
      <button class="modal-close" aria-label="Fermer">✕</button>
      <p>Chargement des informations...</p>
    </div>
  `;

  document.body.appendChild(modal);

  const close = () => {
    modal.remove();
    document.removeEventListener("keydown", escapeModal);
  };

  function escapeModal(event) {
    if (event.key === "Escape") close();
  }

  modal.querySelector(".modal-close").addEventListener("click", close);

  modal.addEventListener("click", event => {
    if (event.target === modal) close();
  });

  document.addEventListener("keydown", escapeModal);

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

  if (!modal.isConnected) return;

  const platforms = (details.platforms || [])
    .map(item => item.platform?.name)
    .filter(Boolean)
    .join(", ");

  const genres = (details.genres || [])
    .map(item => item.name)
    .filter(Boolean)
    .join(", ");

  const description =
    details.description_raw ||
    details.description ||
    "Aucune description disponible.";

  const website = safeURL(details.website || "");

  modal.querySelector(".game-modal-content").innerHTML = `
    <button class="modal-close" aria-label="Fermer">✕</button>

    <img
      class="modal-cover"
      src="${safeURL(details.background_image || "")}"
      alt="${escapeHTML(details.name || "Jeu vidéo")}"
    >

    <div class="modal-information">

      <p class="eyebrow">VORTEX GAMING • GAMEVERSE</p>

      <h2>${escapeHTML(details.name || "Jeu vidéo")}</h2>

      <div class="modal-stats">
        <span>⭐ ${escapeHTML(String(details.rating || "N/A"))}</span>
        <span>📅 ${escapeHTML(details.released || "Inconnue")}</span>
      </div>

      <p>
        <strong>Genres :</strong>
        ${escapeHTML(genres || "Non renseignés")}
      </p>

      <p>
        <strong>Plateformes :</strong>
        ${escapeHTML(platforms || "Non renseignées")}
      </p>

      <h3>À propos du jeu</h3>

      <p class="modal-description">
        ${escapeHTML(stripHTML(description))}
      </p>

      <button class="modal-favorite vortex-button">
        ${isFavorite(game.id)
          ? "♥ Retirer des favoris"
          : "♡ Ajouter aux favoris"}
      </button>

      ${website !== "#" ? `
        <a
          class="modal-website"
          href="${website}"
          target="_blank"
          rel="noopener noreferrer">
          Site officiel ↗
        </a>
      ` : ""}

    </div>
  `;

  modal.querySelector(".modal-close").addEventListener("click", close);

  modal.querySelector(".modal-favorite").addEventListener(
    "click",
    event => {
      toggleFavorite(game, event.currentTarget);

      event.currentTarget.textContent = isFavorite(game.id)
        ? "♥ Retirer des favoris"
        : "♡ Ajouter aux favoris";
    }
  );
}

/* =========================================
   SECURITY
========================================= */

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

  element.innerHTML = escapeHTML(value);

  return element.textContent;
}

function safeURL(value) {
  try {
    const url = new URL(value);

    if (
      url.protocol === "https:" ||
      url.protocol === "http:"
    ) {
      return escapeHTML(url.href);
    }

  } catch {}

  return "#";
}

/* =========================================
   GAME CARDS
========================================= */

function createGameCard(game) {
  const card = document.createElement("article");

  card.className = "game-card";

  const image = document.createElement("img");

  image.src = safeURL(game.background_image || "") === "#"
    ? ""
    : safeURL(game.background_image);

  image.alt = game.name || "Jeu vidéo";
  image.loading = "lazy";

  image.onerror = () => {
    image.style.display = "none";
  };

  const title = document.createElement("h3");

  title.textContent = game.name || "Jeu sans nom";

  const information = document.createElement("p");

  information.textContent =
    "⭐ " + (game.rating || "N/A") +
    " | " + (game.released || "Date inconnue");

  const favoriteBtn = document.createElement("button");

  favoriteBtn.className = "favorite-button";

  favoriteBtn.textContent = isFavorite(game.id)
    ? "♥ Favori"
    : "♡ Favoris";

  favoriteBtn.addEventListener("click", () => {
    toggleFavorite(game, favoriteBtn);
  });

  const detailsBtn = document.createElement("button");

  detailsBtn.className = "details-button";
  detailsBtn.textContent = "Voir le jeu";

  detailsBtn.addEventListener("click", () => {
    showGameDetails(game);
  });

  card.append(
    image,
    title,
    information,
    favoriteBtn,
    detailsBtn
  );

  return card;
}

/* =========================================
   GENRES
========================================= */

async function loadGenres() {
  if (!genreSelect) return;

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
    console.warn("Genres indisponibles.");
  }
}

/* =========================================
   SEARCH
========================================= */

let searchTimer;

searchInput?.addEventListener("input", () => {
  clearTimeout(searchTimer);

  searchTimer = setTimeout(() => {
    currentSearch = searchInput.value.trim();

    fetchGames(true);
  }, 450);
});

/* =========================================
   FILTERS
========================================= */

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

/* =========================================
   START VORTEX GAMING
========================================= */

async function startVortex() {
  await syncPlayer();

  updateXPDisplay();

  loadGenres();

  if (gamesContainer) {
    fetchGames(true);
  }
}

startVortex();
