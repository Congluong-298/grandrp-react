import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { boardMeta } from "./Leaderboard";
import {
  Brand,
  CheckIcon,
  CloseIcon,
  Crest,
  CrownIcon,
  DiamondDownload,
  DiscordIcon,
  formatValue,
  GemButton,
  LAUNCHER_URL,
  SERVERS,
  Sparkle,
} from "./ui";

const NAV_LINKS = [
  { href: "#bang-xep-hang", label: "Xếp hạng" },
  { href: "#bat-dau", label: "Bắt đầu" },
  { href: "#phong-cach", label: "Thành phố" },
];

const DRAWER_LINKS = [
  ...NAV_LINKS,
  { href: "#thu-vien", label: "Thư viện" },
  { href: "#qua-tang", label: "Quà tặng" },
  { href: "#cong-dong", label: "Cộng đồng" },
];

export function Ticker({ data, promoCode }) {
  const items = useMemo(() => {
    const boardItems = (data?.boards ?? [])
      .filter((b) => b.rows?.length)
      .map((b) => ({
        k: b.id,
        label: boardMeta(b).tab,
        name: b.rows[0].name,
        value: formatValue(b.unit, b.rows[0].value, true),
      }));

    const baseItems = [
      ...SERVERS.map((s) => ({
        k: s.code,
        label: s.label,
        name: s.ip,
        value: "",
      })),
      { k: "promo", label: "Mã tân thủ", name: promoCode, value: "" },
      { k: "free", label: "Launcher", name: "Miễn phí · tự cập nhật", value: "" },
    ];

    return boardItems.length ? [...boardItems, ...baseItems] : baseItems;
  }, [data, promoCode]);

  const renderRow = (hidden) => (
    <ul className="lx-ticker__row" aria-hidden={hidden || undefined}>
      {items.map((item) => (
        <li key={item.k}>
          {item.value ? (
            <CrownIcon size={13} className="lx-ticker__crown" />
          ) : (
            <Sparkle size={9} className="lx-ticker__dot" />
          )}
          <span className="lx-ticker__label">{item.label}</span>
          <b>{item.name}</b>
          {item.value && <em>{item.value}</em>}
        </li>
      ))}
    </ul>
  );

  return (
    <div className="lx-ticker" role="region" aria-label="Tin nhanh">
      <div className="lx-ticker__track">
        {renderRow(false)}
        {renderRow(true)}
      </div>
    </div>
  );
}

export function Header({
  isLoggedIn,
  isAdmin,
  discordUrl,
  menuOpen,
  onToggleMenu,
  onOpenAuth,
  onDownload,
}) {
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onToggleMenu(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen, onToggleMenu]);

  const discord = discordUrl || "https://discord.gg/grandrpvn";

  return (
    <>
      <header className={`lx-header${solid || menuOpen ? " is-solid" : ""}`}>
        <div className="lx-wrap lx-header__bar">
          <nav className="lx-header__nav" aria-label="Điều hướng trang">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ))}
            <a
              href={discord}
              target="_blank"
              rel="noreferrer"
              className="lx-header__discord"
            >
              <DiscordIcon size={16} /> Discord
            </a>
          </nav>

          <Link to="/" className="lx-header__brand" aria-label="GRANDRP — trang chủ">
            <Brand />
          </Link>

          <div className="lx-header__actions">
            {isAdmin && (
              <Link className="lx-link lx-hide-md" to="/dashboard/client">
                Quản trị
              </Link>
            )}
            {isLoggedIn ? (
              <GemButton size="sm" href="/dashboard/client" className="lx-hide-md">
                Trang cá nhân
              </GemButton>
            ) : (
              <GemButton
                size="sm"
                onClick={() => onOpenAuth("login")}
                className="lx-hide-md"
              >
                Đăng nhập
              </GemButton>
            )}
            <DiamondDownload
              size="sm"
              className="lx-header__dl"
              label="Tải launcher"
              onDownload={onDownload}
            />
            <button
              type="button"
              className={`lx-burger${menuOpen ? " is-open" : ""}`}
              aria-label={menuOpen ? "Đóng menu" : "Mở menu"}
              aria-expanded={menuOpen}
              aria-controls="lx-drawer"
              onClick={() => onToggleMenu(!menuOpen)}
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      <div id="lx-drawer" className={`lx-drawer${menuOpen ? " is-open" : ""}`} aria-hidden={!menuOpen}>
        <div className="lx-drawer__scrim" onClick={() => onToggleMenu(false)} />
        <div className="lx-drawer__panel" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="lx-drawer__top">
            <Brand compact />
            <button
              type="button"
              className="lx-iconbtn"
              aria-label="Đóng menu"
              onClick={() => onToggleMenu(false)}
            >
              <CloseIcon />
            </button>
          </div>

          <nav className="lx-drawer__nav">
            {DRAWER_LINKS.map((link, idx) => (
              <a key={link.href} href={link.href} onClick={() => onToggleMenu(false)}>
                <span>{String(idx + 1).padStart(2, "0")}</span>
                {link.label}
              </a>
            ))}
            <a href={discord} target="_blank" rel="noreferrer">
              <span>
                <DiscordIcon size={14} />
              </span>
              Discord
            </a>
            {isAdmin && (
              <Link to="/dashboard/client" onClick={() => onToggleMenu(false)}>
                <span>★</span>
                Quản trị
              </Link>
            )}
          </nav>

          <div className="lx-drawer__cta">
            <DiamondDownload
              size="md"
              label="Tải launcher"
              sub="Miễn phí · Windows 10/11 · 12 MB"
              onDownload={() => {
                onToggleMenu(false);
                onDownload();
              }}
            />
            {isLoggedIn ? (
              <GemButton href="/dashboard/client" className="lx-block">
                Trang cá nhân
              </GemButton>
            ) : (
              <div className="lx-drawer__auth">
                <GemButton onClick={() => onOpenAuth("login")}>Đăng nhập</GemButton>
                <GemButton onClick={() => onOpenAuth("register")}>Đăng ký</GemButton>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export function MobileDownloadBar({ onDownload, hidden }) {
  const [anchorVisible, setAnchorVisible] = useState(true);

  useEffect(() => {
    const anchors = Array.from(document.querySelectorAll("[data-lx-dl-anchor]"));
    if (!anchors.length || typeof IntersectionObserver === "undefined") return;

    const visibleSet = new Set();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visibleSet.add(entry.target);
          else visibleSet.delete(entry.target);
        }
        setAnchorVisible(visibleSet.size > 0);
      },
      { threshold: 0.15 }
    );

    anchors.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const shown = !anchorVisible && !hidden;

  return (
    <div className={`lx-mbar${shown ? " is-shown" : ""}`} aria-hidden={!shown}>
      <Crest size="sm" />
      <div className="lx-mbar__text">
        <strong>GRANDRP Launcher</strong>
        <span>Windows · 12 MB · Miễn phí</span>
      </div>
      <DiamondDownload size="sm" label="Tải" onDownload={onDownload} />
    </div>
  );
}

export function DownloadToast({ open, onClose, isLoggedIn, onOpenAuth }) {
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(20000);

  useEffect(() => {
    if (open) {
      remainingRef.current = 20000;
    } else {
      setPaused(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open || paused) return;
    const started = Date.now();
    const timer = setTimeout(onClose, remainingRef.current);
    return () => {
      clearTimeout(timer);
      remainingRef.current = Math.max(0, remainingRef.current - (Date.now() - started));
    };
  }, [open, paused, onClose]);

  return (
    <div
      className={`lx-toast${open ? " is-open" : ""}${paused ? " is-paused" : ""}`}
      role="status"
      aria-live="polite"
      aria-hidden={!open}
      inert={!open ? "" : undefined}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setPaused(false);
        }
      }}
    >
      <button
        type="button"
        className="lx-toast__close"
        onClick={onClose}
        aria-label="Đóng"
      >
        <CloseIcon size={16} />
      </button>
      <p className="lx-toast__title">
        <span className="lx-toast__tick">
          <CheckIcon size={14} />
        </span>
        Launcher đang được tải về
      </p>
      <ol className="lx-toast__steps">
        <li>Mở tệp vừa tải trong thư mục Downloads.</li>
        <li>
          {isLoggedIn
            ? "Đăng nhập bằng tài khoản của bạn."
            : "Tạo tài khoản GRANDRP nếu bạn chưa có."}
        </li>
        <li>Chọn máy chủ và vào thành phố.</li>
      </ol>
      <div className="lx-toast__actions">
        {!isLoggedIn && (
          <GemButton
            size="sm"
            variant="solid"
            onClick={() => {
              onClose();
              onOpenAuth("register");
            }}
          >
            Đăng ký ngay
          </GemButton>
        )}
        <a className="lx-toast__link" href={LAUNCHER_URL} rel="nofollow">
          Chưa tải được? Thử lại
        </a>
      </div>
      <span
        className="lx-toast__timer"
        aria-hidden="true"
        style={{ animationDuration: "20000ms" }}
      />
    </div>
  );
}
