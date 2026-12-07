
const API_URL = "https://vortex-gaming-api.blazedeamon8.workers.dev/";

const gamesContainer = document.getElementById("games");
const searchInput = document.getElementById("search");
const genreSelect = document.getElementById("genre");
const sortSelect = document.getElementById("sort");
const loadMoreButton = document.getElementById("load-more");
const countElement = document.getElementById("game-count");
const messageElement = document.getElementById("message");

let currentPage = 1;
let totalGames = 0;
let isLoading = false;
let requestNumber = 0;
let currentSearch = "";
let currentGenre = "";
let currentSort = "-rating";

const knownGenres = new Map();

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function displayGame(game) {
  const image = game.background_image || "";
  const genres = (game.genres || [])
    .map(genre => genre.name)
    .filter(Boolean)
    .join(", ");

  const card = document.createElement("article");
  card.className = "game-card";

  card.innerHTML = `
    <img
      src="${escapeHTML(image)}"
      alt="${escapeHTML(game.name)}"
      loading="lazy"
      onerror="this.style.display='none'"
    >
    <div class="game-info">
      <h3>${escapeHTML(game.name)}</h3>
      <p>${escapeHTML(genres || "Genre non renseigné")}</p>
      <p>Sortie : ${escapeHTML(game.released || "Non renseignée")}</p>
      <p>Note : ${Number(game.rating || 0).toFixed(1)}/5</p>
    </div>
  `;

  gamesContainer.appendChild(card);
}

function updateGenres(games) {
  games.forEach(game => {
    (game.genres || []).forEach(genre => {
      if (genre.slug && genre.name) {
        knownGenres.set(genre.slug, genre.name);
      }
    });
  });

  const selected = genreSelect.value;

  genreSelect.innerHTML =
    '<option value="">Tous les genres</option>';

  [...knownGenres.entries()]
    .sort((a, b) => a[1].localeCompare(b[1]))
    .forEach(([slug, name]) => {
      const option = document.createElement("option");
      option.value = slug;
      option.textContent = name;
      genreSelect.appendChild(option);
    });

  genreSelect.value = selected;
}

async function loadGames(reset = false) {
  if (isLoading) return;

  if (reset) {
    currentPage = 1;
    requestNumber++;
    gamesContainer.innerHTML = "";
  }

  const thisRequest = requestNumber;
  isLoading = true;
  loadMoreButton.hidden = true;
  messageElement.textContent = "Chargement des jeux...";

  const params = new URLSearchParams({
    page: String(currentPage),
    page_size: "40",
    ordering: currentSort
  });

  if (currentSearch) params.set("search", currentSearch);
  if (currentGenre) params.set("genres", currentGenre);

  try {
    const response = await fetch(`${API_URL}?${params}`);

    if (!response.ok) {
      throw new Error("Erreur du serveur : " + response.status);
    }

    const data = await response.json();

    if (thisRequest !== requestNumber) return;

    totalGames = Number(data.count || 0);
    countElement.textContent =
      totalGames.toLocaleString("fr-FR") + " jeux référencés";

    updateGenres(data.results || []);

    (data.results || []).forEach(displayGame);

    if (data.results && data.results.length > 0) {
      messageElement.textContent = "";
    } else if (currentPage === 1) {
      messageElement.textContent = "Aucun jeu trouvé.";
    }

    loadMoreButton.hidden = !data.next;
    currentPage++;
  } catch (error) {
    if (thisRequest === requestNumber) {
      messageElement.textContent =
        "Impossible de charger les jeux. Vérifie ta connexion et réessaie.";
      console.error(error);
    }
  } finally {
    isLoading = false;
  }
}

let searchTimer;

searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);

  searchTimer = setTimeout(() => {
    currentSearch = searchInput.value.trim();
    loadGames(true);
  }, 500);
});

genreSelect.addEventListener("change", () => {
  currentGenre = genreSelect.value;
  loadGames(true);
});

sortSelect.addEventListener("change", () => {
  currentSort = sortSelect.value;
  loadGames(true);
});

loadMoreButton.addEventListener("click", () => {
  loadGames(false);
});

loadGames(true);
