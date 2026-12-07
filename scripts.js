// ==========================================
// VORTEX GAMING - SYSTEME PRINCIPAL
// Catalogue RAWG + Menu PRO
// ==========================================

const API_URL = "https://vortex-gaming-api.blazedeamon8.workers.dev/";

// ==========================================
// 1. MENU PRINCIPAL
// ==========================================

const menuBtn = document.getElementById("vortexMenuBtn");
const menu = document.getElementById("vortexMenu");
const overlay = document.getElementById("vortexOverlay");
const closeBtn = document.getElementById("vortexClose");

function openMenu() {
    if (!menu || !overlay) return;

    menu.classList.add("active");
    overlay.classList.add("active");
    document.body.classList.add("menu-open");

    if (menuBtn) {
        menuBtn.setAttribute("aria-expanded", "true");
    }
}

function closeMenu() {
    if (!menu || !overlay) return;

    menu.classList.remove("active");
    overlay.classList.remove("active");
    document.body.classList.remove("menu-open");

    if (menuBtn) {
        menuBtn.setAttribute("aria-expanded", "false");
    }
}

if (menuBtn) menuBtn.addEventListener("click", openMenu);
if (closeBtn) closeBtn.addEventListener("click", closeMenu);
if (overlay) overlay.addEventListener("click", closeMenu);

if (menu) {
    menu.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", closeMenu);
    });
}

document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeMenu();
});

// ==========================================
// 2. ELEMENTS DU CATALOGUE
// ==========================================

const gamesContainer = document.getElementById("games");
const searchInput = document.getElementById("search");
const genreSelect = document.getElementById("genre");
const sortSelect = document.getElementById("sort");
const loadMoreBtn = document.getElementById("load-more");
const gameCount = document.getElementById("game-count");
const message = document.getElementById("message");

let currentPage = 1;
let currentSearch = "";
let currentGenre = "";
let currentOrdering = "-rating";
let totalGames = 0;
let hasMore = false;
let loading = false;
let searchTimer;

// ==========================================
// 3. CHARGEMENT DES JEUX
// ==========================================

async function loadGames(reset = true) {

    if (loading) return;

    if (!gamesContainer) return;

    loading = true;

    if (reset) {
        currentPage = 1;
        gamesContainer.innerHTML = "<p>Chargement des jeux...</p>";
        if (loadMoreBtn) loadMoreBtn.hidden = true;
    }

    if (message) message.textContent = "";

    const params = new URLSearchParams({
        page: currentPage,
        page_size: 20,
        ordering: currentOrdering
    });

    if (currentSearch.trim()) {
        params.set("search", currentSearch.trim());
    }

    if (currentGenre) {
        params.set("genres", currentGenre);
    }

    try {
        const response = await fetch(API_URL + "?" + params.toString());

        if (!response.ok) {
            throw new Error("Erreur API : " + response.status);
        }

        const data = await response.json();

        if (!Array.isArray(data.results)) {
            throw new Error("Réponse API invalide");
        }

        totalGames = data.count || 0;
        hasMore = Boolean(data.next);

        if (reset) {
            gamesContainer.innerHTML = "";
        }

        if (data.results.length === 0 && reset) {
            gamesContainer.innerHTML =
                "<p>Aucun jeu trouvé. Essaie une autre recherche.</p>";
        }

        data.results.forEach(game => {
            displayGame(game);
            addGenreOption(game);
        });

        if (gameCount) {
            gameCount.textContent =
                totalGames.toLocaleString("fr-FR") + " jeux disponibles";
        }

        if (loadMoreBtn) {
            loadMoreBtn.hidden = !hasMore;
        }

    } catch (error) {

        console.error("VORTEX GAMING :", error);

        if (reset) {
            gamesContainer.innerHTML =
                "<p>Impossible de charger les jeux. Vérifie la connexion et réessaie.</p>";
        }

        if (message) {
            message.textContent = "Erreur de connexion au catalogue.";
        }

    } finally {
        loading = false;
    }
}

// ==========================================
// 4. AFFICHAGE DES CARTES
// ==========================================

function displayGame(game) {

    const card = document.createElement("article");
    card.className = "game-card";

    const image = document.createElement("img");
    image.src = game.background_image || "";
    image.alt = game.name || "Jeu vidéo";
    image.loading = "lazy";

    image.onerror = function () {
        this.style.display = "none";
    };

    const content = document.createElement("div");
    content.className = "game-info";

    const title = document.createElement("h3");
    title.textContent = game.name || "Jeu sans nom";

    const rating = document.createElement("p");
    rating.textContent = "★ " + (game.rating || "Non noté");

    const release = document.createElement("p");
    release.textContent = "Sortie : " + (game.released || "Inconnue");

    const platforms = document.createElement("p");
    platforms.textContent = "Plateformes : " +
        (game.platforms || [])
        .map(item => item.platform.name)
        .slice(0, 3)
        .join(", ");

    content.append(title, rating, release, platforms);
    card.append(image, content);

    gamesContainer.appendChild(card);
}

// ==========================================
// 5. FILTRES PAR GENRE
// ==========================================

function addGenreOption(game) {

    if (!genreSelect || !game.genres) return;

    game.genres.forEach(genre => {

        const exists = [...genreSelect.options].some(
            option => option.value === genre.slug
        );

        if (!exists) {
            const option = document.createElement("option");
            option.value = genre.slug;
            option.textContent = genre.name;
            genreSelect.appendChild(option);
        }
    });
}

if (genreSelect) {
    genreSelect.addEventListener("change", () => {
        currentGenre = genreSelect.value;
        loadGames(true);
    });
}

// ==========================================
// 6. RECHERCHE
// ==========================================

if (searchInput) {
    searchInput.addEventListener("input", () => {

        clearTimeout(searchTimer);

        searchTimer = setTimeout(() => {
            currentSearch = searchInput.value;
            loadGames(true);
        }, 500);

    });
}

// ==========================================
// 7. TRI DES JEUX
// ==========================================

if (sortSelect) {
    sortSelect.addEventListener("change", () => {
        currentOrdering = sortSelect.value;
        loadGames(true);
    });
}

// ==========================================
// 8. CHARGER PLUS
// ==========================================

if (loadMoreBtn) {
    loadMoreBtn.addEventListener("click", () => {

        if (!hasMore || loading) return;

        currentPage++;
        loadGames(false);

    });
}

// ==========================================
// 9. DEMARRAGE
// ==========================================

loadGames(true);
