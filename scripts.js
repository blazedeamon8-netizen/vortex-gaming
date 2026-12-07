// ===== VORTEX GAMING PRO MENU =====

const vortexMenuBtn = document.getElementById("vortexMenuBtn");
const vortexMenu = document.getElementById("vortexMenu");
const vortexOverlay = document.getElementById("vortexOverlay");
const vortexClose = document.getElementById("vortexClose");

function openVortexMenu() {
  vortexMenu.classList.add("active");
  vortexOverlay.classList.add("active");
  document.body.classList.add("menu-open");
  vortexMenuBtn.setAttribute("aria-expanded", "true");
}

function closeVortexMenu() {
  vortexMenu.classList.remove("active");
  vortexOverlay.classList.remove("active");
  document.body.classList.remove("menu-open");
  vortexMenuBtn.setAttribute("aria-expanded", "false");
}

vortexMenuBtn.addEventListener("click", openVortexMenu);
vortexClose.addEventListener("click", closeVortexMenu);
vortexOverlay.addEventListener("click", closeVortexMenu);

vortexMenu.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", closeVortexMenu);
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeVortexMenu();
  }
});
