/*
 * Alarm panel identification gallery.
 *
 * Works without JavaScript: brand pills jump to section anchors and clicking
 * any photo opens the image file directly. With JavaScript enabled, pills
 * filter sections in place and clicking a photo opens the lightbox dialog.
 */

const LIGHTBOX_SIZES = "(min-width: 1000px) 880px, 94vw";

const pluralisePanels = (count) => (count === 1 ? "panel" : "panels");

const initPanelGallery = () => {
  const root = document.querySelector("[data-panel-gallery]");
  const dialog = document.querySelector("[data-panel-lightbox]");
  if (!root) return;

  const pills = [...root.querySelectorAll("[data-brand-filter]")];
  const sections = [...root.querySelectorAll("[data-panel-brand]")];
  const statusEl = root.querySelector("[data-filter-status]");
  const totalPanels = sections.reduce(
    (sum, section) => sum + Number(section.dataset.brandCount || 0),
    0,
  );

  const validSlugs = new Set(
    sections.map((section) => section.dataset.panelBrand),
  );

  const setActiveBrand = (slug, { updateHash = false } = {}) => {
    const active = validSlugs.has(slug) ? slug : "all";

    for (const pill of pills) {
      const isMatch = pill.dataset.brandFilter === active;
      pill.classList.toggle("is-active", isMatch);
      if (isMatch) {
        pill.setAttribute("aria-current", "true");
      } else {
        pill.removeAttribute("aria-current");
      }
    }

    let matchedSection = null;
    for (const section of sections) {
      const show = active === "all" || section.dataset.panelBrand === active;
      section.hidden = !show;
      if (show && active !== "all") matchedSection = section;
    }
    root.dataset.filtered = active === "all" ? "false" : "true";

    if (statusEl) {
      if (active === "all") {
        statusEl.textContent = `Showing all ${totalPanels} ${pluralisePanels(totalPanels)}.`;
      } else if (matchedSection) {
        const count = Number(matchedSection.dataset.brandCount || 0);
        const name = matchedSection.dataset.brandName || active;
        statusEl.textContent = `Showing ${count} ${name} ${pluralisePanels(count)}.`;
      }
    }

    if (updateHash && typeof history.replaceState === "function") {
      const nextUrl =
        active === "all"
          ? `${window.location.pathname}${window.location.search}`
          : `#brand-${active}`;
      history.replaceState(null, "", nextUrl);
    }
  };

  for (const pill of pills) {
    pill.addEventListener("click", (event) => {
      event.preventDefault();
      setActiveBrand(pill.dataset.brandFilter, { updateHash: true });
    });
  }

  const syncFromHash = () => {
    const hash = window.location.hash;
    if (hash.startsWith("#brand-")) {
      setActiveBrand(hash.slice("#brand-".length));
    } else if (hash === "#all-panels") {
      setActiveBrand("all");
    }
  };

  syncFromHash();
  window.addEventListener("hashchange", syncFromHash);

  if (!dialog || typeof dialog.showModal !== "function") return;

  const stage = dialog.querySelector("[data-lightbox-stage]");
  const titleEl = dialog.querySelector("[data-lightbox-title]");
  const counterEl = dialog.querySelector("[data-lightbox-counter]");
  const emailLink = dialog.querySelector("[data-lightbox-email]");
  const prevBtn = dialog.querySelector("[data-lightbox-prev]");
  const nextBtn = dialog.querySelector("[data-lightbox-next]");
  const closeBtn = dialog.querySelector("[data-lightbox-close]");

  let visibleTriggers = [];
  let currentIndex = 0;

  const getVisibleTriggers = () =>
    sections
      .filter((section) => !section.hidden)
      .flatMap((section) => [
        ...section.querySelectorAll("[data-panel-trigger]"),
      ]);

  const cloneMedia = (trigger) => {
    const picture = trigger.querySelector("picture");
    if (picture) {
      const clone = picture.cloneNode(true);
      for (const el of clone.querySelectorAll("[sizes]")) {
        el.sizes = LIGHTBOX_SIZES;
      }
      const img = clone.querySelector("img");
      if (img) {
        img.loading = "eager";
        img.decoding = "sync";
      }
      return clone;
    }

    const fallback = document.createElement("img");
    fallback.src = trigger.getAttribute("href") || "";
    fallback.alt = trigger.dataset.panelLabel || "";
    return fallback;
  };

  const renderLightbox = (index) => {
    const trigger = visibleTriggers[index];
    if (!trigger || !stage) return;

    currentIndex = index;
    const label = trigger.dataset.panelLabel || "";

    stage.replaceChildren(cloneMedia(trigger));
    if (titleEl) titleEl.textContent = label;
    if (counterEl) {
      counterEl.textContent = `${index + 1} of ${visibleTriggers.length}`;
    }
    if (emailLink) {
      const address = emailLink.dataset.emailAddress || "";
      const prefix = (emailLink.dataset.emailSubjectPrefix || "").trim();
      const subjectText = prefix ? `${prefix} ${label}` : label;
      emailLink.href = `mailto:${address}?subject=${encodeURIComponent(subjectText)}`;
    }
    if (prevBtn) prevBtn.disabled = index <= 0;
    if (nextBtn) nextBtn.disabled = index >= visibleTriggers.length - 1;
  };

  const openLightbox = (trigger) => {
    visibleTriggers = getVisibleTriggers();
    const index = visibleTriggers.indexOf(trigger);
    if (index === -1) return;

    renderLightbox(index);
    dialog.showModal();
  };

  const stepLightbox = (delta) => {
    const nextIndex = currentIndex + delta;
    if (nextIndex >= 0 && nextIndex < visibleTriggers.length) {
      renderLightbox(nextIndex);
    }
  };

  root.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-panel-trigger]");
    if (!trigger) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    openLightbox(trigger);
  });

  if (prevBtn) prevBtn.addEventListener("click", () => stepLightbox(-1));
  if (nextBtn) nextBtn.addEventListener("click", () => stepLightbox(1));
  if (closeBtn) closeBtn.addEventListener("click", () => dialog.close());

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      stepLightbox(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      stepLightbox(1);
    }
  });
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initPanelGallery, {
    once: true,
  });
} else {
  initPanelGallery();
}
