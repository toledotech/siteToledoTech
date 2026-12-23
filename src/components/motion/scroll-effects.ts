// Ref callbacks de efeitos ligados à rolagem. O conteúdo não depende deles.

/** Revela blocos que ainda estão abaixo da tela. Sem JavaScript ou com movimento reduzido, nada é escondido. */
export function reveal(element: HTMLElement | null) {
  if (!element || element.dataset.reveal === "shown") return;
  if (!window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
  if (!element.dataset.reveal && element.getBoundingClientRect().top < window.innerHeight) return;

  element.dataset.reveal = "hidden";
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      element.dataset.reveal = "shown";
      observer.disconnect();
    },
    // A margem superior conta como visto o que a rolagem saltou sem passar pela tela.
    { rootMargin: "100000px 0px -48px 0px" },
  );
  observer.observe(element);

  return () => observer.disconnect();
}

/** Parallax discreto, só em telas largas com mouse. Sobe no máximo 64 px. */
export function parallax(element: HTMLElement | null) {
  if (!element) return;

  const media = window.matchMedia("(min-width: 64rem) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  let frame = 0;
  const update = () => {
    frame = 0;
    const offset = media.matches ? Math.min(window.scrollY * 0.12, 64) : 0;
    element.style.transform = offset ? `translate3d(0, ${-offset}px, 0)` : "";
  };
  const schedule = () => {
    frame ||= requestAnimationFrame(update);
  };

  window.addEventListener("scroll", schedule, { passive: true });
  media.addEventListener("change", schedule);
  update();

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("scroll", schedule);
    media.removeEventListener("change", schedule);
  };
}
