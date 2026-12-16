/** Ref callback: marca o elemento fora da tela para o CSS parar as animações contínuas. */
export function pauseOffscreen(element: Element | null) {
  if (!element) return;

  const observer = new IntersectionObserver(([entry]) => {
    element.toggleAttribute("data-offscreen", !entry?.isIntersecting);
  });
  observer.observe(element);

  return () => observer.disconnect();
}
