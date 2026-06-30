/* LLM Stylometry — UI: nav scroll, reveal animations, active links */

document.addEventListener("DOMContentLoaded", () => {
  // Nav scroll state
  const nav = document.getElementById("nav");
  const sections = [];
  document.querySelectorAll(".nav-link").forEach(link => {
    const href = link.getAttribute("href");
    if (href && href.startsWith("#")) {
      const section = document.querySelector(href);
      if (section) sections.push({ link, section });
    }
  });

  let ticking = false;
  const onScroll = () => {
    if (!ticking) {
      requestAnimationFrame(() => {
        // Nav shadow
        nav.classList.toggle("scrolled", window.scrollY > 10);

        // Active link
        const scrollY = window.scrollY + 100;
        let active = null;
        sections.forEach(({ link, section }) => {
          if (section.offsetTop <= scrollY) active = link;
        });
        sections.forEach(({ link }) => link.classList.toggle("active", link === active));

        ticking = false;
      });
      ticking = true;
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });

  // Smooth scroll for nav links
  document.querySelectorAll('.nav-link[href^="#"]').forEach(link => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const target = document.querySelector(link.getAttribute("href"));
      if (target) target.scrollIntoView({ behavior: "smooth" });
    });
  });

  // Intersection Observer for reveals
  const revealEls = document.querySelectorAll(".reveal");
  if (revealEls.length > 0 && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      }),
      { threshold: 0.12 }
    );
    revealEls.forEach(el => observer.observe(el));
  }

  // Lazy-render methodology charts when scrolled into view
  const methodology = document.getElementById("methodology");
  if (methodology && "IntersectionObserver" in window) {
    let rendered = false;
    const chartObs = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !rendered) {
        rendered = true;
        const check = setInterval(() => {
          if (window.fingerprints) { clearInterval(check); initMethodologyCharts(); }
        }, 80);
        setTimeout(() => clearInterval(check), 6000);
        chartObs.unobserve(methodology);
      }
    }, { threshold: 0.05 });
    chartObs.observe(methodology);
  } else {
    // Fallback: render immediately
    setTimeout(() => {
      const check = setInterval(() => {
        if (window.fingerprints) { clearInterval(check); initMethodologyCharts(); }
      }, 80);
      setTimeout(() => clearInterval(check), 3000);
    }, 500);
  }
});
