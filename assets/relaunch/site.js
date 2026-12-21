const header = document.querySelector("[data-header]");
const heroDownload = document.querySelector("[data-hero-download]");
const menu = document.querySelector("[data-mobile-menu]");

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

if (menu) {
  menu.addEventListener("click", (event) => {
    if (event.target.closest("a")) menu.open = false;
  });

  menu.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.open) {
      menu.open = false;
      menu.querySelector("summary").focus();
    }
  });
}

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
if (!reduceMotion.matches && "IntersectionObserver" in window && "animate" in Element.prototype) {
  const revealObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      revealObserver.unobserve(entry.target);
      if (reduceMotion.matches) continue;

      entry.target.animate([
        { opacity: 0.62, transform: "translateY(12px)" },
        { opacity: 1, transform: "translateY(0)" }
      ], { duration: 460, easing: "cubic-bezier(.2,.65,.3,1)" });
    }
  }, { threshold: 0.12 });

  for (const item of document.querySelectorAll("[data-reveal]")) {
    if (item.getBoundingClientRect().top >= window.innerHeight) revealObserver.observe(item);
  }

  document.querySelector(".hero-stage")?.animate([
    { opacity: 0.72, transform: "translateY(9px)" },
    { opacity: 1, transform: "translateY(0)" }
  ], { duration: 430, easing: "ease-out" });
}
