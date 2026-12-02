import { useCallback, useEffect, useState } from "react";
import { ArrowIcon, CloseIcon, SectionHead } from "./ui";

const SCREENS = Array.from({ length: 11 }, (_, i) => `/landing/img/screens/${i + 1}-min.jpg`);
const REEL_TOP = SCREENS.slice(0, 6).map((src, i) => ({ src, i }));
const REEL_BOTTOM = SCREENS.slice(6).map((src, i) => ({ src, i: i + 6 }));

export default function Gallery() {
  const [activeIndex, setActiveIndex] = useState(null);

  const close = useCallback(() => setActiveIndex(null), []);
  const next = useCallback(
    () => setActiveIndex((prev) => (prev === null ? null : (prev + 1) % SCREENS.length)),
    []
  );
  const prev = useCallback(
    () =>
      setActiveIndex((prev) =>
        prev === null ? null : (prev - 1 + SCREENS.length) % SCREENS.length
      ),
    []
  );

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
    };
    document.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [activeIndex, close, next, prev]);

  const renderReel = (items, reverse) => (
    <div className={`lx-reel${reverse ? " lx-reel--rev" : ""}`}>
      <div className="lx-reel__track">
        {[false, true].map((dup) =>
          items.map(({ src, i }) => (
            <button
              key={`${dup ? "d" : "o"}-${src}`}
              type="button"
              className="lx-shot"
              onClick={() => setActiveIndex(i)}
              aria-label={`Xem ảnh ${i + 1}`}
              tabIndex={dup ? -1 : undefined}
              aria-hidden={dup || undefined}
            >
              <img src={src} alt="" loading="lazy" decoding="async" />
            </button>
          ))
        )}
      </div>
    </div>
  );

  return (
    <section id="thu-vien" className="lx-section lx-gallery">
      <div className="lx-wrap">
        <SectionHead
          eyebrow="Thư viện"
          title={
            <>
              Khoảnh khắc <em>trong thành phố</em>
            </>
          }
          desc="Những khung hình do chính người chơi GRANDRP ghi lại."
        />
      </div>

      <div className="lx-gallery__reels">
        {renderReel(REEL_TOP, false)}
        {renderReel(REEL_BOTTOM, true)}
      </div>

      {activeIndex !== null && (
        <div
          className="lx-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`Ảnh ${activeIndex + 1} / ${SCREENS.length}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <button
            type="button"
            className="lx-lightbox__close lx-iconbtn"
            onClick={close}
            aria-label="Đóng"
          >
            <CloseIcon />
          </button>
          <button
            type="button"
            className="lx-lightbox__nav lx-lightbox__nav--prev lx-iconbtn"
            onClick={prev}
            aria-label="Ảnh trước"
          >
            <ArrowIcon className="lx-flip" />
          </button>
          <img
            className="lx-lightbox__img"
            src={SCREENS[activeIndex]}
            alt={`Ảnh ${activeIndex + 1}`}
          />
          <button
            type="button"
            className="lx-lightbox__nav lx-lightbox__nav--next lx-iconbtn"
            onClick={next}
            aria-label="Ảnh sau"
          >
            <ArrowIcon />
          </button>
          <span className="lx-lightbox__count">
            {activeIndex + 1} / {SCREENS.length}
          </span>
        </div>
      )}
    </section>
  );
}
