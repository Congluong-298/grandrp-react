import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { LOGO_MARK, LOGO_WORDMARK } from "./ui";

export function DashboardModal({ isOpen, onClose, title, children }) {
  const titleId = useId();
  const panelRef = useRef(null);
  const anchorRef = useRef(null);
  const [portalTarget, setPortalTarget] = useState(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useLayoutEffect(() => {
    if (!isOpen) return;
    const shell = anchorRef.current?.closest(".fx-shell");
    setPortalTarget(shell instanceof HTMLElement ? shell : document.body);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !portalTarget) return;
    const prevFocus = document.activeElement;
    const panel = panelRef.current;
    const firstInput = panel?.querySelector(
      'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled])'
    );
    (firstInput || panel)?.focus({ preventScroll: true });

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab" || !panel) return;
      const focusables = Array.from(
        panel.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null);

      if (focusables.length === 0) {
        e.preventDefault();
        panel.focus();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === panel)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      if (prevFocus && typeof prevFocus.focus === "function") {
        prevFocus.focus({ preventScroll: true });
      }
    };
  }, [isOpen, portalTarget]);

  if (!isOpen) return null;

  const modalNode = (
    <div className="gm-modal">
      <div className="gm-modal__backdrop" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        className="gm-modal__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="gm-modal__head">
          <img
            className="gm-modal__mark"
            src={LOGO_MARK}
            alt=""
            width={34}
            height={34}
            decoding="async"
          />
          <h2 className="gm-modal__title" id={titleId}>
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="gm-modal__close"
            aria-label="Đóng"
          >
            <i className="fas fa-xmark" aria-hidden="true" />
          </button>
        </div>
        <div className="gm-modal__body">{children}</div>
      </div>
    </div>
  );

  return (
    <>
      <span ref={anchorRef} hidden />
      {portalTarget ? createPortal(modalNode, portalTarget) : null}
    </>
  );
}

const THEME_KEY = "gr-theme";

export default function DashboardShell({
  user,
  isAdmin = false,
  active,
  navGroups = [],
  children,
  className,
  tenant,
}) {
  const navigate = useNavigate();
  const [mounted, setMounted] = useState(false);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      if (localStorage.getItem(THEME_KEY) === "dark") {
        setDark(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const setTheme = (isDark) => {
    setDark(isDark);
    try {
      localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
    } catch {
      // ignore storage errors
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    navigate("/");
  };

  const initial = user?.name?.trim()?.[0]?.toUpperCase() || "U";
  const scopeClass = mounted && dark ? "fx-dark-scope" : "fx-light-scope";
  const roleLabel = user?.role === "admin" ? "Quản trị" : "Thành viên";

  const mainNav = [
    {
      key: "client",
      href: "/dashboard/client",
      icon: "fa-gauge-high",
      label: "Bảng điều khiển",
      short: "Tài khoản",
    },
    {
      key: "shield",
      href: "/dashboard/shield",
      icon: "fa-shield-virus",
      label: "Shield CDN",
      short: "Shield",
    },
    ...(isAdmin
      ? [
          {
            key: "admin",
            href: "/dashboard/admin",
            icon: "fa-shield-halved",
            label: "Quản trị",
            short: "Quản trị",
          },
        ]
      : []),
    {
      key: "home",
      href: "/",
      icon: "fa-house",
      label: "Trang chủ",
      short: "Trang chủ",
    },
  ];

  const subItems = navGroups.flatMap((g) => g.items);

  return (
    <div
      className={`fx-shell ${scopeClass} gr-app${className ? ` ${className}` : ""}`}
      data-adm-tenant={tenant}
    >
      <aside className="gr-sidebar" aria-label="Điều hướng bảng điều khiển">
        <div className="gr-sidebar__card">
          <Link to="/" className="gr-brand" aria-label="GRAND ROLEPLAY — về trang chủ">
            <img
              className="gr-brand__logo"
              src={LOGO_WORDMARK}
              alt="GRAND ROLEPLAY"
              width={640}
              height={173}
              decoding="async"
            />
            <span className="gr-brand__tag">
              {active === "admin"
                ? "Bảng quản trị"
                : active === "shield"
                ? "Shield CDN"
                : "Trung tâm tài khoản"}
            </span>
          </Link>

          {user && (
            <div className="gr-user">
              <div className="gr-user__avatar" aria-hidden="true">
                {initial}
              </div>
              <div className="gr-user__info">
                <p className="gr-user__name" title={user.name}>
                  {user.name}
                </p>
                <div className="gr-user__meta">
                  {user.balance !== undefined && (
                    <span className="gr-user__balance">
                      {user.balance.toLocaleString("vi-VN")}đ
                    </span>
                  )}
                  <span className="gr-user__role">{roleLabel}</span>
                </div>
              </div>
            </div>
          )}

          <nav className="gr-nav">
            <p className="gr-nav__label">Tổng quan</p>
            {mainNav.map((item) => (
              <Link
                key={item.key}
                to={item.href}
                aria-current={item.key === active ? "page" : undefined}
                className={`gr-nav__item${item.key === active ? " gr-nav__item--active" : ""}`}
              >
                <i className={`fas ${item.icon}`} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>

          {navGroups.map((group) => (
            <nav className="gr-nav" key={group.title}>
              <p className="gr-nav__label">{group.title}</p>
              {group.items.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={item.onClick}
                  aria-current={item.active ? "true" : undefined}
                  className={`gr-nav__item${item.active ? " gr-nav__item--active" : ""}`}
                >
                  <i className={`fas ${item.icon}`} aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.count !== undefined && item.count > 0 && (
                    <span className="gr-nav__count">{item.count}</span>
                  )}
                </button>
              ))}
            </nav>
          ))}

          <div className="gr-nav__spacer" />

          <div className="gr-nav__foot">
            <div className="gr-theme" role="group" aria-label="Giao diện">
              <button
                type="button"
                className={`gr-theme__opt${!dark ? " is-active" : ""}`}
                aria-pressed={!dark}
                onClick={() => setTheme(false)}
              >
                <i className="fas fa-sun" aria-hidden="true" />
                <span>Sáng</span>
              </button>
              <button
                type="button"
                className={`gr-theme__opt${dark ? " is-active" : ""}`}
                aria-pressed={dark}
                onClick={() => setTheme(true)}
              >
                <i className="fas fa-moon" aria-hidden="true" />
                <span>Tối</span>
              </button>
            </div>

            <button
              onClick={handleLogout}
              className="gr-nav__item gr-nav__item--danger"
              type="button"
            >
              <i className="fas fa-right-from-bracket" aria-hidden="true" />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>
      </aside>

      <main className="gr-main">
        <div className="gr-mtop">
          <Link to="/" className="gr-mtop__brand" aria-label="GRAND ROLEPLAY — về trang chủ">
            <img
              src={LOGO_WORDMARK}
              alt="GRAND ROLEPLAY"
              width={640}
              height={173}
              decoding="async"
            />
          </Link>
          <span className="gr-mtop__spacer" />
          <button
            type="button"
            className="gr-mtop__btn"
            onClick={() => setTheme(!dark)}
            aria-label={dark ? "Chuyển sang giao diện Sáng" : "Chuyển sang giao diện Tối"}
            title={dark ? "Giao diện Sáng" : "Giao diện Tối"}
          >
            <i className={`fas ${dark ? "fa-sun" : "fa-moon"}`} aria-hidden="true" />
          </button>
          {user && (
            <span className="gr-mtop__avatar" title={user.name} aria-hidden="true">
              {initial}
            </span>
          )}
        </div>

        <div className="gr-main__inner">
          {subItems.length > 0 && (
            <div className="gr-subnav">
              {subItems.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={item.onClick}
                  aria-current={item.active ? "true" : undefined}
                  className={`gr-subnav__item${item.active ? " gr-subnav__item--active" : ""}`}
                >
                  <i className={`fas ${item.icon}`} aria-hidden="true" />
                  <span>{item.shortLabel || item.label}</span>
                  {item.count !== undefined && item.count > 0 && <span>({item.count})</span>}
                </button>
              ))}
            </div>
          )}
          {children}
        </div>
      </main>

      <nav className="gr-mobilenav" aria-label="Điều hướng chính">
        {mainNav.map((item) => (
          <Link
            key={item.key}
            to={item.href}
            aria-current={item.key === active ? "page" : undefined}
            className={`gr-mobilenav__item${
              item.key === active ? " gr-mobilenav__item--active" : ""
            }`}
          >
            <i className={`fas ${item.icon}`} aria-hidden="true" />
            <span>{item.short}</span>
          </Link>
        ))}
        <button
          className="gr-mobilenav__item gr-mobilenav__item--danger"
          onClick={handleLogout}
          type="button"
        >
          <i className="fas fa-right-from-bracket" aria-hidden="true" />
          <span>Thoát</span>
        </button>
      </nav>
    </div>
  );
}
