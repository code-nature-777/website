const header = document.querySelector("[data-header]");
const heroDownload = document.querySelector("[data-hero-download]");
const menus = document.querySelectorAll("[data-mobile-menu], [data-language-menu]");

if (header && heroDownload && "IntersectionObserver" in window) {
  let downloadObserver;

  function observeDownload() {
    downloadObserver?.disconnect();
    const headerHeight = Math.ceil(header.getBoundingClientRect().height);
    const button = heroDownload.getBoundingClientRect();
    header.toggleAttribute("data-download-visible", button.bottom <= headerHeight || button.top >= window.innerHeight);

    downloadObserver = new IntersectionObserver(([entry]) => {
      header.toggleAttribute("data-download-visible", !entry.isIntersecting);
    }, { rootMargin: `-${headerHeight}px 0px 0px 0px` });

    downloadObserver.observe(heroDownload);
  }

  observeDownload();
  window.addEventListener("resize", observeDownload, { passive: true });
}

for (const menu of menus) {
  menu.addEventListener("click", (event) => {
    if (event.target.closest("a")) menu.open = false;
  });

  menu.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.open) {
      menu.open = false;
      menu.querySelector("summary").focus();
    }
  });

  menu.addEventListener("toggle", () => {
    if (!menu.open) return;
    for (const other of menus) {
      if (other !== menu) other.open = false;
    }
  });
}

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
if (!reduceMotion.matches && "IntersectionObserver" in window) {
  const activeDevices = new Map();
  let frame = 0;

  function updateDevices() {
    frame = 0;
    for (const [device, state] of activeDevices) {
      // Keep advancing through the first entrance when the user reverses direction.
      state.progress = Math.max(state.progress, Math.min(1, (window.scrollY - state.start) / state.distance));
      if (state.progress === 1) {
        device.style.removeProperty("--device-offset");
        activeDevices.delete(device);
        continue;
      }

      const offset = device.dataset.scrollDevice === "hero"
        ? -Math.sin(state.progress * Math.PI)
        : (1 - state.progress) ** 2;
      device.style.setProperty("--device-offset", offset.toFixed(3));
    }

    if (!activeDevices.size) window.removeEventListener("scroll", scheduleDeviceUpdate);
  }

  function scheduleDeviceUpdate() {
    if (!frame) frame = requestAnimationFrame(updateDevices);
  }

  const entranceObserver = new IntersectionObserver((entries) => {
    if (reduceMotion.matches) return;
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      entranceObserver.unobserve(target);
      if (target.dataset.entrance === "waiting") target.dataset.entrance = "visible";
      if (!target.hasAttribute("data-scroll-device")) continue;

      activeDevices.set(target, {
        start: window.scrollY,
        distance: Math.max(220, window.innerHeight * 0.42),
        progress: 0
      });
      window.addEventListener("scroll", scheduleDeviceUpdate, { passive: true });
      scheduleDeviceUpdate();
    }
  }, { rootMargin: "0px 0px -32px 0px" });

  for (const item of document.querySelectorAll("[data-reveal], [data-scroll-device]")) {
    if (item.hasAttribute("data-reveal") && item.getBoundingClientRect().top >= window.innerHeight) {
      item.dataset.entrance = "waiting";
    }
    if (item.dataset.entrance === "waiting" || item.hasAttribute("data-scroll-device")) {
      entranceObserver.observe(item);
    }
  }

  const hero = document.querySelector(".hero-stage");
  if (hero && hero.getBoundingClientRect().bottom > 0) hero.dataset.entrance = "hero";

  reduceMotion.addEventListener("change", (event) => {
    if (!event.matches) return;
    entranceObserver.disconnect();
    cancelAnimationFrame(frame);
    window.removeEventListener("scroll", scheduleDeviceUpdate);
    for (const device of activeDevices.keys()) device.style.removeProperty("--device-offset");
    activeDevices.clear();
    for (const item of document.querySelectorAll("[data-entrance]")) delete item.dataset.entrance;
  });
}
