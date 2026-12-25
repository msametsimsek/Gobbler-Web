import { useEffect, useState, type ReactNode } from "react";
import { catalog } from "../domain/catalog";
import c435 from "../../assets/gobbler-c435.jpg";
import rt160 from "../../assets/gobbler-rt160.jpg";
import s160 from "../../assets/gobbler-s160.jpg";

const slides = [
  { model: catalog[3], image: c435 },
  { model: catalog[4], image: rt160 },
  { model: catalog[5], image: s160 },
];

export function LoginShowcase({ brand }: { brand: ReactNode }) {
  const [index, setIndex] = useState(0);
  // Do not start motion before checking the browser's accessibility preference.
  const [reducedMotion, setReducedMotion] = useState(true);
  const [visible, setVisible] = useState(true);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReducedMotion(media.matches);
    const updateVisibility = () =>
      setVisible(document.visibilityState !== "hidden");
    updateMotion();
    updateVisibility();
    media.addEventListener("change", updateMotion);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      media.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, []);

  const rotating = !reducedMotion && visible && !hovered;
  useEffect(() => {
    if (!rotating) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % slides.length);
    }, 6500);
    return () => {
      window.clearInterval(timer);
    };
  }, [rotating]);

  const { model } = slides[index];
  return (
    <aside className="auth-showcase" aria-label="Göbbler ürün kataloğu">
      {brand}
      <div className="auth-showcase-content">
        <div className="auth-hero-copy">
          <h2>
            Filonuz
            <br />
            tek merkezde.
          </h2>
          <p>Makine takibi, bakım ve satış sonrası hizmetler.</p>
        </div>
        <div
          className="auth-gallery"
          aria-label="Göbbler katalog modelleri"
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") setHovered(true);
          }}
          onPointerLeave={() => setHovered(false)}
        >
          <div className="auth-gallery-stage">
            {slides.map((slide, i) => (
              <img
                key={slide.model.name}
                className={
                  "auth-gallery-image" + (i === index ? " is-active" : "")
                }
                src={slide.image}
                alt=""
                aria-hidden="true"
                fetchPriority={i === 0 ? "high" : "low"}
                decoding="async"
              />
            ))}
          </div>
          <div className="auth-gallery-caption">
            <div className="auth-model" aria-live="off">
              <strong>{model.name}</strong>
              <span>{model.category}</span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
