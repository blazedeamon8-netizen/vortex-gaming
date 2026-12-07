const API_URL = "https://vortex-gaming-api.blazedeamon8.workers.dev/";

const gamesContainer = document.getElementById("games");
const searchInput = document.getElementById("search");
const genreSelect = document.getElementById("genre");
const sortSelect = document.getElementById("sort");
const loadMoreButton = document.getElementById("load-more");
const countElement = document.getElementById("game-count");
const messageElement = document.getElementById("message");

let currentPage = 1;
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
  const card = document.createElement("article");
  card.className = "game-card";

  const image = document.createElement("img");
  image.src = game.background_image || "";
  image.alt = game.name || "Jeu vidéo";
  image.loading = "lazy";
  image.onerror = () => image.style.display = "none";

  const info = document.createElement("div");
  info.className = "game-info";

  const title = document.createElement("h3");
  title.textContent = game.name || "Jeu sans nom";

  const genre = document.createElement("p");
  genre.textContent = (game.genres || [])
    .map(item => item.name)
    .join(", ") || "Genre non renseigné";

  const release = document.createElement("p");
  release.textContent = "Sortie : " + (game.released || "Non renseignée");

  const rating = document.createElement("p");
  rating.textContent = "Note : " + Number(game.rating || 0).toFixed(1) + "/5";

  info.append(title, genre, release, rating);
  card.append(image, info);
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
  genreSelect.innerHTML = '<option value="">Tous les genres</option>';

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
    const response = await fetch(API_URL + "?" + params.toString());

    if (!response.ok) {
      throw new Error("Erreur serveur : " + response.status);
    }

    const data = await response.json();

    if (thisRequest !== requestNumber) return;

    document.getElementById("game-count").textContent =
      Number(data.count || 0).toLocaleString("fr-FR") + " jeux référencés";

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
        "Impossible de charger les jeux. Vérifie ta connexion.";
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
