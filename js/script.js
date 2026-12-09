// ============================================
// UTILITIES - Fonctions réutilisables
// ============================================

/**
 * Ouvre une modal avec animation
 * @param {HTMLElement} modal - L'élément modal principal
 * @param {HTMLElement} box - La boîte à animer
 */
function openModal(modal, box) {
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  requestAnimationFrame(() => {
    box.classList.remove("scale-95", "opacity-0");
    box.classList.add("scale-100", "opacity-100");
  });
}

/**
 * Ferme une modal avec animation
 * @param {HTMLElement} modal - L'élément modal principal
 * @param {HTMLElement} box - La boîte à animer
 * @param {number} duration - Durée de l'animation (ms)
 */
function closeModal(modal, box, duration = 250) {
  box.classList.remove("scale-100", "opacity-100");
  box.classList.add("scale-95", "opacity-0");
  setTimeout(() => {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  }, duration);
}

/**
 * Charge du contenu HTML depuis une URL et l'insère dans un conteneur
 * @param {string} url - URL du contenu
 * @param {HTMLElement} contentContainer - Élément où insérer le contenu
 * @param {string} errorMsg - Message d'erreur personnalisé
 */
async function loadContent(url, contentContainer, errorMsg) {
  contentContainer.innerHTML = "<p class='text-center text-gray-500'>Chargement...</p>";
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Erreur de chargement");
    const html = await response.text();
    contentContainer.innerHTML = html;
    applyTranslations(contentContainer);
  } catch (err) {
    contentContainer.innerHTML = `<p class='text-red-600 text-center'>${errorMsg}</p>`;
  }
}

/**
 * Initialise une modal avec contenu chargeable
 * @param {string} modalId - ID du conteneur modal
 * @param {string} boxId - ID de la boîte à animer
 * @param {string} contentId - ID du conteneur de contenu
 * @param {string} closeBtnId - ID du bouton fermer
 * @param {string} dataAttr - Attribut data des boutons (ex: "data-resume")
 * @param {string} errorMsg - Message d'erreur personnalisé
 */
function initLoadableModal(modalId, boxId, contentId, closeBtnId, dataAttr, errorMsg) {
  const modal = document.getElementById(modalId);
  const box = document.getElementById(boxId);
  const content = document.getElementById(contentId);
  const closeBtn = document.getElementById(closeBtnId);

  if (!modal || !box || !content || !closeBtn) return;

  if (dataAttr === "data-resume") {
    initResumeTabs(content);
  }

  // Ouvrir la modal via boutons avec data-*
  document.querySelectorAll(`[${dataAttr}]`).forEach(btn => {
    btn.addEventListener("click", async () => {
      const url = btn.getAttribute(dataAttr);
      if (!url) return;
      openModal(modal, box);
      await loadContent(url, content, errorMsg);
    });
  });

  // Fermer via bouton ou clic fond
  const handleCloseModal = () => closeModal(modal, box);
  closeBtn.addEventListener("click", handleCloseModal);
  modal.addEventListener("click", e => {
    if (e.target === modal) handleCloseModal();
  });
}

function initResumeTabs(content) {
  content.addEventListener("click", event => {
    const selectedTab = event.target.closest("[data-resume-tab]");
    if (!selectedTab || !content.contains(selectedTab)) return;

    content.querySelectorAll("[data-resume-tab]").forEach(tab => {
      const isSelected = tab === selectedTab;
      tab.setAttribute("aria-selected", String(isSelected));
      tab.setAttribute("tabindex", isSelected ? "0" : "-1");
      tab.classList.toggle("border-green-700", isSelected);
      tab.classList.toggle("text-green-700", isSelected);
      tab.classList.toggle("font-semibold", isSelected);
      tab.classList.toggle("border-transparent", !isSelected);
      tab.classList.toggle("text-gray-500", !isSelected);
    });

    content.querySelectorAll("[data-resume-panel]").forEach(panel => {
      panel.classList.toggle("hidden", panel.id !== selectedTab.getAttribute("aria-controls"));
    });
  });
}

// ============================================
// Menu burger
// ============================================
const burger = document.getElementById("burger");
const mobileMenu = document.getElementById("mobileMenu");
burger.addEventListener("click", () => {
  mobileMenu.classList.toggle("hidden");
});

// ============================================
// MODALES CHARGABLES
// ============================================
document.addEventListener("DOMContentLoaded", () => {
  loadStandings();

  // Résumés de matchs
  initLoadableModal(
    "resume-modal",
    "resume-box",
    "resume-content",
    "close-modal",
    "data-resume",
    "Impossible de charger le résumé 😕"
  );

  // Équipes
  initLoadableModal(
    "equipe-modal",
    "equipe-box",
    "equipe-content",
    "close-equipe",
    "data-equipe",
    "Impossible de charger l'équipe"
  );

  // Affiche (sans contenu à charger, juste image)
  const modal = document.getElementById("affiche-modal");
  const closeAffiBtn = document.getElementById("close-affiche");

  if (closeAffiBtn && modal) {
    const handleCloseAffiche = () => {
      modal.classList.add("hidden");
      modal.classList.remove("flex");
      document.getElementById("affiche-modal-img").src = "";
    };

    closeAffiBtn.addEventListener("click", handleCloseAffiche);
    modal.addEventListener("click", e => {
      if (e.target === modal) handleCloseAffiche();
    });
  }

  // Gestion des zoom affiches
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".zoom-affiche");
    const affiModal = document.getElementById("affiche-modal");
    const modalImg = document.getElementById("affiche-modal-img");

    if (!affiModal) return;

    // Ouvrir
    if (btn) {
      modalImg.src = btn.dataset.img;
      affiModal.classList.remove("hidden");
      affiModal.classList.add("flex");
      return;
    }

    // Fermer si clic sur le fond (PAS sur l'image)
    if (!affiModal.classList.contains("hidden")) {
      if (e.target === affiModal) {
        affiModal.classList.add("hidden");
        affiModal.classList.remove("flex");
        modalImg.src = "";
      }
    }
  });
});

async function loadStandings() {
  const loading = document.getElementById("standings-loading");
  const error = document.getElementById("standings-error");
  const content = document.getElementById("standings-content");
  const rows = document.getElementById("standings-rows");
  const updatedNote = document.getElementById("standings-updated-note");
  const updated = document.getElementById("standings-updated");

  if (!loading || !error || !content || !rows || !updatedNote || !updated) return;

  try {
    const response = await fetch(
      `/data/standings-dn2-ouest.json?t=${Date.now()}`,
      { cache: "no-store" }
    );
    if (!response.ok) {
      throw new Error(`Erreur HTTP ${response.status} lors du chargement du classement.`);
    }

    const data = await response.json();
    if (
      !Array.isArray(data.standings) ||
      data.standings.length === 0 ||
      !data.standings.every(isValidStanding) ||
      typeof data.retrievedAt !== "string" ||
      Number.isNaN(Date.parse(data.retrievedAt))
    ) {
      throw new Error("Le fichier de classement contient des données invalides.");
    }

    data.standings.forEach(standing => {
      const row = document.createElement("tr");
      const isBasqueXiii = standing.team.toLowerCase() === "basque xiii";
      if (isBasqueXiii) row.className = "font-semibold";

      [
        standing.position,
        standing.team,
        standing.points,
        standing.played,
        standing.wins,
        standing.draws,
        standing.losses,
        standing.difference > 0 ? `+${standing.difference}` : standing.difference
      ].forEach((value, index) => {
        const cell = document.createElement("td");
        cell.className = [
          "px-1",
          "py-2",
          index === 1 ? "" : "text-center",
          index > 2 && index < 7 ? "hidden sm:table-cell" : "",
          isBasqueXiii ? "bg-green-200" : "",
          isBasqueXiii && index === 0 ? "border-l-4 border-green-700" : ""
        ].filter(Boolean).join(" ");
        cell.textContent = value;
        row.appendChild(cell);
      });

      rows.appendChild(row);
    });

    const locale = {
      fr: "fr-FR",
      eu: "eu-ES",
      en: "en-GB"
    }[localStorage.getItem("lang")] || "fr-FR";
    updated.textContent = new Date(data.retrievedAt).toLocaleString(locale);
    updatedNote.hidden = false;
    loading.hidden = true;
    content.hidden = false;
  } catch (err) {
    console.error("Impossible de charger le classement de la Poule Ouest.", err);
    loading.hidden = true;
    error.hidden = false;
  }
}

function isValidStanding(standing) {
  return standing &&
    Number.isInteger(standing.position) &&
    typeof standing.team === "string" &&
    standing.team.length > 0 &&
    Number.isInteger(standing.points) &&
    Number.isInteger(standing.played) &&
    Number.isInteger(standing.wins) &&
    Number.isInteger(standing.draws) &&
    Number.isInteger(standing.losses) &&
    Number.isInteger(standing.difference);
}
