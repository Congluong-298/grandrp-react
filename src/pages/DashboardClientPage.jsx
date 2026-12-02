import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardShell, { DashboardModal } from "../components/DashboardShell";
import { LAUNCHER_URL, LOGO_MARK } from "../components/ui";

const TABS = [
  { id: "overview", label: "Tổng quan", icon: "fa-house" },
  { id: "security", label: "Bảo mật", icon: "fa-shield-halved" },
  { id: "history", label: "Lịch sử", icon: "fa-clock-rotate-left" },
];

const DISCORD_URL = "https://discord.gg/grandrpvn";

function maskEmail(email) {
  const [local, domain] = email.split("@");
  if (!domain) return email;
  const masked =
    local.length <= 2
      ? local[0] + "***"
      : local[0] + "***" + local[local.length - 1];
  return `${masked}@${domain}`;
}

function parseUA(ua) {
  if (!ua) return "Không rõ";
  if (ua.includes("FiveM") || ua.includes("CitizenFX")) return "FiveM Client";
  if (ua.includes("launcher") || ua.includes("Launcher")) return "Game Launcher";
  if (ua.includes("Chrome")) return "Chrome";
  if (ua.includes("Firefox")) return "Firefox";
  if (ua.includes("Safari")) return "Safari";
  if (ua.includes("Edge")) return "Edge";
  return ua.substring(0, 40) + (ua.length > 40 ? "..." : "");
}

function SectionCard({ icon, title, actionLabel, actionIcon, onAction, padded = false, children }) {
  return (
    <section className="fx-section fx-fade-up">
      <header className="fx-section__header">
        <div className="fx-section__icon">
          <i className={`fas ${icon}`} />
        </div>
        <h2 className="fx-section__title">{title}</h2>
        {actionLabel && (
          <button type="button" className="fx-section__action" onClick={onAction}>
            {actionIcon && <i className={`fas ${actionIcon}`} />}
            {actionLabel}
          </button>
        )}
      </header>
      <div className={`fx-section__body${padded ? " fx-section__body--padded" : ""}`}>
        {children}
      </div>
    </section>
  );
}

function InfoRow({
  icon,
  iconVariant = "default",
  title,
  sub,
  meta,
  metaStrong,
  metaStrongAccent,
  onClick,
  href,
  showChevron = false,
  staticRow = false,
}) {
  const iconCls =
    iconVariant === "default" ? "fx-row__icon" : `fx-row__icon fx-row__icon--${iconVariant}`;

  const content = (
    <>
      <div className={iconCls}>
        <i className={`fas ${icon}`} />
      </div>
      <div className="fx-row__body">
        <div className="fx-row__title">{title}</div>
        {sub && <div className="fx-row__sub">{sub}</div>}
      </div>
      {(meta || metaStrong) && (
        <div className="fx-row__meta">
          {metaStrong && (
            <p
              className={`fx-row__meta-strong${
                metaStrongAccent ? " fx-row__meta-strong--accent" : ""
              }`}
            >
              {metaStrong}
            </p>
          )}
          {meta && <div>{meta}</div>}
        </div>
      )}
      {showChevron && <i className="fas fa-chevron-right fx-row__chevron" />}
    </>
  );

  if (href) {
    return (
      <a
        href={href}
        target={href.startsWith("http") ? "_blank" : undefined}
        rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
        className={`fx-row${staticRow ? " fx-row--static" : ""}`}
      >
        {content}
      </a>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="fx-row">
        {content}
      </button>
    );
  }
  return <div className={`fx-row${staticRow ? " fx-row--static" : ""}`}>{content}</div>;
}

function AlertBanner({ msg }) {
  if (!msg.text) return null;
  const isError = msg.type === "error";
  return (
    <div
      className={`gr-alert ${isError ? "gr-alert--danger" : "gr-alert--success"}`}
      role={isError ? "alert" : "status"}
      key={msg.text}
    >
      <i
        className={`fas ${isError ? "fa-circle-exclamation" : "fa-circle-check"}`}
        aria-hidden="true"
      />
      <span>{msg.text}</span>
    </div>
  );
}

function ModalInput({ id, icon, type = "text", value, onChange, placeholder, autoComplete }) {
  return (
    <div className="fx-field">
      <i className={`fas ${icon} fx-field__icon`} aria-hidden="true" />
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        className="fx-input"
        placeholder={placeholder}
        autoComplete={autoComplete}
      />
    </div>
  );
}

function ModalPasswordInput({ id, value, onChange, placeholder, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div className="fx-field fx-field--toggle">
      <i className="fas fa-lock fx-field__icon" aria-hidden="true" />
      <input
        id={id}
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        className="fx-input"
        placeholder={placeholder}
        autoComplete={autoComplete}
      />
      <button
        type="button"
        className="fx-field__toggle"
        onClick={() => setShow((prev) => !prev)}
        aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
        aria-pressed={show}
      >
        <i className={`fas ${show ? "fa-eye-slash" : "fa-eye"}`} aria-hidden="true" />
      </button>
    </div>
  );
}

export default function DashboardClientPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("overview");
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [topupModalOpen, setTopupModalOpen] = useState(false);
  const [topupAmount, setTopupAmount] = useState("100000");
  const [topupOrder, setTopupOrder] = useState(null);

  const [currentEmail, setCurrentEmail] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");

  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");

  const [alertMsg, setAlertMsg] = useState({ type: "", text: "" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await fetch("/api/topup");
        if (!res.ok) {
          navigate("/?modal=login");
          return;
        }
        const data = await res.json();
        setUser(data);
        setNewEmail(data.email || "");
      } catch {
        navigate("/?modal=login");
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, [navigate]);

  const loadHistory = async () => {
    setHistoryLoading(true);
    try {
      const res = await fetch("/api/auth/login-history?limit=30");
      if (res.ok) {
        const json = await res.json();
        setHistory(json.history || []);
      }
    } catch {
      // ignore
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    if (tab === "history" && history.length === 0) {
      loadHistory();
    }
  }, [tab, history.length]);

  const handleChangeEmail = async (e) => {
    e.preventDefault();
    setAlertMsg({ type: "", text: "" });
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/change-email", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentEmail,
          newEmail,
          password: emailPassword,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setAlertMsg({
          type: "success",
          text: `${json.message}. Đang đăng xuất...`,
        });
        setTimeout(async () => {
          try {
            await fetch("/api/auth/logout", { method: "POST" });
          } catch {
            // ignore
          }
          navigate("/?modal=login");
        }, 1500);
      } else {
        setAlertMsg({ type: "error", text: json.error || "Không thể đổi email" });
      }
    } catch {
      setAlertMsg({ type: "error", text: "Đã xảy ra lỗi" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setAlertMsg({ type: "", text: "" });
    if (newPw !== confirmPw) {
      setAlertMsg({ type: "error", text: "Mật khẩu xác nhận không khớp" });
      return;
    }
    if (newPw.length < 6) {
      setAlertMsg({ type: "error", text: "Mật khẩu mới phải có ít nhất 6 ký tự" });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: currentPw,
          newPassword: newPw,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setAlertMsg({
          type: "success",
          text: `${json.message}. Đang đăng xuất...`,
        });
        setTimeout(async () => {
          try {
            await fetch("/api/auth/logout", { method: "POST" });
          } catch {
            // ignore
          }
          navigate("/?modal=login");
        }, 1500);
      } else {
        setAlertMsg({ type: "error", text: json.error || "Không thể đổi mật khẩu" });
      }
    } catch {
      setAlertMsg({ type: "error", text: "Đã xảy ra lỗi" });
    } finally {
      setSubmitting(false);
    }
  };

  const openEmailModal = () => {
    setAlertMsg({ type: "", text: "" });
    setCurrentEmail("");
    setNewEmail("");
    setEmailPassword("");
    setEmailModalOpen(true);
  };

  const openPwModal = () => {
    setAlertMsg({ type: "", text: "" });
    setCurrentPw("");
    setNewPw("");
    setConfirmPw("");
    setPwModalOpen(true);
  };

  const handleCreateSepayOrder = async (e) => {
    e.preventDefault();
    setAlertMsg({ type: "", text: "" });
    setSubmitting(true);
    try {
      const res = await fetch("/api/topup/sepay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: Number(topupAmount) }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAlertMsg({ type: "error", text: json.error || "Không thể tạo đơn nạp VietQR" });
        return;
      }
      setTopupOrder(json.order);
    } catch {
      setAlertMsg({ type: "error", text: "Đã xảy ra lỗi khi tạo mã VietQR" });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <DashboardShell user={user} isAdmin={user?.role === "admin"} active="client">
        <div className="fx-loading" role="status">
          <div className="fx-loading__orb">
            <div className="fx-loading__ring" />
            <img className="fx-loading__mark" src={LOGO_MARK} alt="" width={40} height={40} />
          </div>
          <p className="fx-loading__text">Đang tải</p>
        </div>
      </DashboardShell>
    );
  }

  const activeTab = TABS.find((t) => t.id === tab);
  const stats = [
    {
      icon: "fa-wallet",
      label: "Số dư tài khoản",
      value: `${(user?.balance ?? 0).toLocaleString("vi-VN")}đ`,
      accent: "gold",
    },
    {
      icon: "fa-circle-check",
      label: "Trạng thái",
      value: "Online",
      accent: "green",
    },
    {
      icon: "fa-user-shield",
      label: "Vai trò",
      value: user?.role === "admin" ? "Quản trị" : "Người chơi",
      accent: "purple",
    },
  ];

  const navGroups = [
    {
      title: "Tài khoản",
      items: TABS.map((t) => ({
        key: t.id,
        label: t.label,
        shortLabel: t.label,
        icon: t.icon,
        onClick: () => setTab(t.id),
        active: tab === t.id,
      })),
    },
  ];

  return (
    <DashboardShell
      user={user}
      isAdmin={user?.role === "admin"}
      active="client"
      navGroups={navGroups}
    >
      <section className="gr-hero">
        <div className="gr-hero__content">
          <p className="gr-hero__eyebrow">Trung tâm tài khoản</p>
          <h1 className="gr-hero__title">
            Xin chào, <span className="gr-hero__name">{user?.name}</span>
          </h1>
          <p className="gr-hero__sub">
            Quản lý số dư, bảo mật và lịch sử đăng nhập của bạn tại một nơi.
          </p>
          <div className="gr-hero__actions">
            <a className="fx-btn fx-btn--gold" href={LAUNCHER_URL} rel="nofollow">
              <i className="fas fa-download" aria-hidden="true" />
              Tải launcher
            </a>
            <a
              className="fx-btn fx-btn--ghost"
              href={DISCORD_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              <i className="fa-brands fa-discord" aria-hidden="true" />
              Discord cộng đồng
            </a>
          </div>
        </div>
      </section>

      <div className="gr-statgrid">
        {stats.map((st) => (
          <div className={`gr-statcard gr-accent--${st.accent}`} key={st.label}>
            <div className="gr-statcard__icon">
              <i className={`fas ${st.icon}`} />
            </div>
            <div>
              <p className="gr-statcard__label">{st.label}</p>
              <p className="gr-statcard__value">{st.value}</p>
            </div>
          </div>
        ))}
      </div>

      <section className="gr-panel gr-fade" key={tab}>
        <header className="gr-panel__head">
          <div className="gr-panel__head-icon">
            <i className={`fas ${activeTab?.icon}`} />
          </div>
          <div>
            <h2 className="gr-panel__title">{activeTab?.label}</h2>
            <p className="gr-panel__desc">
              {tab === "overview" && "Thông tin tài khoản và các thao tác nhanh."}
              {tab === "security" && "Email, mật khẩu và trạng thái bảo mật của bạn."}
              {tab === "history" && "Lịch sử đăng nhập từ website và launcher."}
            </p>
          </div>
        </header>

        <div className="gr-panel__body">
          {tab === "overview" && (
            <div className="gr-cols">
              <SectionCard icon="fa-id-card" title="Thông tin tài khoản">
                <InfoRow icon="fa-user" title="Họ và tên" metaStrong={user?.name} staticRow />
                <InfoRow
                  icon="fa-at"
                  title="Tên đăng nhập"
                  metaStrong={user?.username}
                  staticRow
                />
                <InfoRow
                  icon="fa-envelope"
                  iconVariant="info"
                  title="Email"
                  metaStrong={user?.email ? maskEmail(user.email) : ""}
                  staticRow
                />
                <InfoRow
                  icon="fa-wallet"
                  iconVariant="success"
                  title="Số dư tài khoản"
                  metaStrong={`${(user?.balance ?? 0).toLocaleString("vi-VN")}đ`}
                  metaStrongAccent
                  staticRow
                />
              </SectionCard>

              <SectionCard icon="fa-bolt" title="Thao tác nhanh">
                <InfoRow
                  icon="fa-qrcode"
                  iconVariant="info"
                  title="Nạp tiền VietQR (SePay)"
                  sub={
                    <span>
                      <i className="fas fa-bolt" />
                      Tự động tạo mã QR chuyển khoản 24/7
                    </span>
                  }
                  onClick={() => {
                    setAlertMsg({ type: "", text: "" });
                    setTopupOrder(null);
                    setTopupModalOpen(true);
                  }}
                  showChevron
                />
                {user?.role === "admin" && (
                  <InfoRow
                    icon="fa-crown"
                    iconVariant="warn"
                    title="Bảng quản trị (Admin)"
                    sub={
                      <span>
                        <i className="fas fa-database" />
                        Quản lý tài khoản, duyệt nạp tiền &amp; cài đặt SQL
                      </span>
                    }
                    onClick={() => navigate("/dashboard/admin")}
                    showChevron
                  />
                )}
                <InfoRow
                  icon="fa-shield-virus"
                  iconVariant="success"
                  title="GrandRP Shield CDN"
                  sub={
                    <span>
                      <i className="fas fa-server" />
                      Tạo URL /files &amp; khóa adhesive_cdnKey cho FXServer
                    </span>
                  }
                  onClick={() => navigate("/dashboard/shield")}
                  showChevron
                />
                <InfoRow
                  icon="fa-envelope"
                  iconVariant="info"
                  title="Đổi địa chỉ email"
                  sub={
                    <span>
                      <i className="fas fa-info-circle" />
                      Cập nhật email mới, sau đó bạn cần đăng nhập lại
                    </span>
                  }
                  onClick={openEmailModal}
                  showChevron
                />
                <InfoRow
                  icon="fa-key"
                  iconVariant="warn"
                  title="Đổi mật khẩu"
                  sub={
                    <span>
                      <i className="fas fa-info-circle" />
                      Đảm bảo tài khoản luôn an toàn
                    </span>
                  }
                  onClick={openPwModal}
                  showChevron
                />
                <InfoRow
                  icon="fa-download"
                  iconVariant="default"
                  title="Tải launcher Grand RP"
                  sub={
                    <span>
                      <i className="fas fa-circle-info" />
                      Phiên bản mới nhất, dành riêng cho cộng đồng Việt
                    </span>
                  }
                  href={LAUNCHER_URL}
                  showChevron
                />
                <InfoRow
                  icon="fa-brands fa-discord"
                  iconVariant="info"
                  title="Tham gia Discord cộng đồng"
                  sub={
                    <span>
                      <i className="fas fa-users" />
                      Trao đổi với người chơi và admin
                    </span>
                  }
                  href={DISCORD_URL}
                  showChevron
                />
              </SectionCard>
            </div>
          )}

          {tab === "security" && (
            <div className="gr-cols">
              <SectionCard icon="fa-user-lock" title="Cài đặt bảo mật">
                <InfoRow
                  icon="fa-envelope"
                  iconVariant="info"
                  title={
                    <>
                      Địa chỉ email
                      <span className="fx-badge fx-badge--success">đã xác thực</span>
                    </>
                  }
                  sub={user?.email ? maskEmail(user.email) : "Chưa cập nhật"}
                  onClick={openEmailModal}
                  showChevron
                />
                <InfoRow
                  icon="fa-key"
                  iconVariant="warn"
                  title="Mật khẩu đăng nhập"
                  sub="Thay đổi mật khẩu để bảo vệ tài khoản"
                  onClick={openPwModal}
                  showChevron
                />
              </SectionCard>

              <SectionCard icon="fa-shield-halved" title="Trạng thái tài khoản">
                <InfoRow
                  icon="fa-shield-halved"
                  iconVariant="success"
                  title={
                    <>
                      Trạng thái bảo mật
                      <span className="fx-badge fx-badge--success">tốt</span>
                    </>
                  }
                  sub="Tài khoản của bạn đã được bảo vệ"
                  staticRow
                />
                <InfoRow
                  icon="fa-circle-info"
                  iconVariant="default"
                  title="Lưu ý"
                  sub="Sau khi đổi email/mật khẩu, bạn sẽ được tự động đăng xuất và cần đăng nhập lại."
                  staticRow
                />
              </SectionCard>
            </div>
          )}

          {tab === "history" && (
            <SectionCard
              icon="fa-clock-rotate-left"
              title="Lịch sử đăng nhập"
              actionLabel={historyLoading ? "Đang tải..." : "Làm mới"}
              actionIcon="fa-rotate-right"
              onAction={loadHistory}
            >
              {historyLoading ? (
                <div
                  className="fx-loading"
                  style={{ minHeight: 200 }}
                  role="status"
                  aria-label="Đang tải"
                >
                  <div className="fx-loading__ring" />
                </div>
              ) : history.length === 0 ? (
                <div className="fx-empty">
                  <i className="fas fa-clock-rotate-left" />
                  <p>Chưa có lịch sử đăng nhập</p>
                </div>
              ) : (
                history.map((item) => (
                  <InfoRow
                    key={item.id}
                    icon={item.status === "success" ? "fa-check" : "fa-xmark"}
                    iconVariant={item.status === "success" ? "success" : "danger"}
                    title={
                      <>
                        {item.status === "success"
                          ? "Đăng nhập thành công"
                          : "Đăng nhập thất bại"}
                        <span
                          className={`fx-badge ${
                            item.login_source === "web" ? "fx-badge--info" : "fx-badge--warn"
                          }`}
                        >
                          <i
                            className={`fas ${
                              item.login_source === "web" ? "fa-globe" : "fa-gamepad"
                            }`}
                          />
                          {item.login_source === "web" ? "Website" : "Launcher"}
                        </span>
                      </>
                    }
                    sub={
                      <>
                        <span>
                          <i className="fas fa-desktop" />
                          {parseUA(item.user_agent)}
                        </span>
                        {item.ip_address && (
                          <span>
                            <i className="fas fa-network-wired" />
                            {item.ip_address}
                          </span>
                        )}
                      </>
                    }
                    metaStrong={new Date(item.created_at).toLocaleString("vi-VN", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    staticRow
                  />
                ))
              )}
            </SectionCard>
          )}
        </div>
      </section>

      <DashboardModal
        isOpen={emailModalOpen}
        onClose={() => setEmailModalOpen(false)}
        title="Thay đổi email"
      >
        <AlertBanner msg={alertMsg} />
        <form onSubmit={handleChangeEmail} className="gm-form">
          <div>
            <label className="fx-label" htmlFor="ce-current">
              Email hiện tại
            </label>
            <ModalInput
              id="ce-current"
              icon="fa-envelope"
              type="email"
              value={currentEmail}
              onChange={setCurrentEmail}
              placeholder="Nhập email hiện tại"
              autoComplete="email"
            />
          </div>
          <div>
            <label className="fx-label" htmlFor="ce-new">
              Email mới
            </label>
            <ModalInput
              id="ce-new"
              icon="fa-at"
              type="email"
              value={newEmail}
              onChange={setNewEmail}
              placeholder="Nhập email mới"
              autoComplete="off"
            />
          </div>
          <div>
            <label className="fx-label" htmlFor="ce-pass">
              Mật khẩu xác nhận
            </label>
            <ModalPasswordInput
              id="ce-pass"
              value={emailPassword}
              onChange={setEmailPassword}
              placeholder="Nhập mật khẩu để xác nhận"
              autoComplete="current-password"
            />
            <p className="fx-hint">
              Sau khi đổi email, bạn sẽ được đăng xuất để đăng nhập lại.
            </p>
          </div>
          <div className="gm-actions">
            <button
              type="button"
              onClick={() => setEmailModalOpen(false)}
              className="fx-btn fx-btn--ghost"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting || !currentEmail || !newEmail || !emailPassword}
              aria-busy={submitting}
              className="fx-btn"
            >
              {submitting ? (
                <>
                  <span className="fx-btn__spin" aria-hidden="true" />
                  Đang xử lý
                </>
              ) : (
                <>
                  <i className="fas fa-check" aria-hidden="true" />
                  Cập nhật
                </>
              )}
            </button>
          </div>
        </form>
      </DashboardModal>

      <DashboardModal
        isOpen={pwModalOpen}
        onClose={() => setPwModalOpen(false)}
        title="Đổi mật khẩu"
      >
        <AlertBanner msg={alertMsg} />
        <form onSubmit={handleChangePassword} className="gm-form">
          <div>
            <label className="fx-label" htmlFor="cp-current">
              Mật khẩu hiện tại
            </label>
            <ModalPasswordInput
              id="cp-current"
              value={currentPw}
              onChange={setCurrentPw}
              placeholder="Nhập mật khẩu hiện tại"
              autoComplete="current-password"
            />
          </div>
          <div>
            <label className="fx-label" htmlFor="cp-new">
              Mật khẩu mới
            </label>
            <ModalPasswordInput
              id="cp-new"
              value={newPw}
              onChange={setNewPw}
              placeholder="Ít nhất 6 ký tự"
              autoComplete="new-password"
            />
          </div>
          <div>
            <label className="fx-label" htmlFor="cp-confirm">
              Xác nhận mật khẩu
            </label>
            <ModalPasswordInput
              id="cp-confirm"
              value={confirmPw}
              onChange={setConfirmPw}
              placeholder="Nhập lại mật khẩu mới"
              autoComplete="new-password"
            />
            <p className="fx-hint">
              Sau khi đổi mật khẩu, bạn sẽ được đăng xuất để đăng nhập lại.
            </p>
          </div>
          <div className="gm-actions">
            <button
              type="button"
              onClick={() => setPwModalOpen(false)}
              className="fx-btn fx-btn--ghost"
            >
              Hủy
            </button>
            <button type="submit" disabled={submitting} aria-busy={submitting} className="fx-btn">
              {submitting ? (
                <>
                  <span className="fx-btn__spin" aria-hidden="true" />
                  Đang xử lý
                </>
              ) : (
                <>
                  <i className="fas fa-key" aria-hidden="true" />
                  Đổi mật khẩu
                </>
              )}
            </button>
          </div>
        </form>
      </DashboardModal>

      <DashboardModal
        isOpen={topupModalOpen}
        onClose={() => setTopupModalOpen(false)}
        title="Nạp tiền VietQR (SePay)"
      >
        <AlertBanner msg={alertMsg} />
        {!topupOrder ? (
          <form onSubmit={handleCreateSepayOrder} className="gm-form">
            <div>
              <label className="fx-label" htmlFor="tp-amount">
                Số tiền muốn nạp (VNĐ)
              </label>
              <ModalInput
                id="tp-amount"
                icon="fa-wallet"
                type="number"
                value={topupAmount}
                onChange={setTopupAmount}
                placeholder="100000"
                autoComplete="off"
              />
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                {["50000", "100000", "299000", "500000"].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className="fx-section__action"
                    onClick={() => setTopupAmount(preset)}
                  >
                    {Number(preset).toLocaleString("vi-VN")}đ
                  </button>
                ))}
              </div>
            </div>
            <div className="gm-actions">
              <button
                type="button"
                onClick={() => setTopupModalOpen(false)}
                className="fx-btn fx-btn--ghost"
              >
                Hủy
              </button>
              <button type="submit" disabled={submitting} className="fx-btn">
                <i className="fas fa-qrcode" aria-hidden="true" />
                {submitting ? "Đang tạo QR..." : "Tạo mã VietQR"}
              </button>
            </div>
          </form>
        ) : (
          <div style={{ display: "grid", gap: 12, textAlign: "center" }}>
            <img
              src={topupOrder.qrUrl}
              alt={`VietQR ${topupOrder.code}`}
              style={{
                width: 220,
                height: 220,
                margin: "0 auto",
                borderRadius: 12,
                background: "#fff",
                padding: 8,
              }}
            />
            <div className="gr-code" style={{ textAlign: "left" }}>
              <pre style={{ fontSize: 12 }}>
                {`Ngân hàng: ${topupOrder.bank}\nSố tài khoản: ${topupOrder.account} (${topupOrder.accountName})\nSố tiền: ${topupOrder.amount.toLocaleString("vi-VN")}đ\nNội dung CK: ${topupOrder.code}`}
              </pre>
            </div>
            <p className="fx-hint" style={{ margin: 0 }}>
              Hệ thống tự động cộng số dư qua SePay Webhook ngay khi nhận được chuyển khoản.
            </p>
            <div className="gm-actions">
              <button
                type="button"
                className="fx-btn fx-btn--ghost"
                onClick={() => setTopupOrder(null)}
              >
                Tạo mã khác
              </button>
              <button
                type="button"
                className="fx-btn"
                onClick={() => setTopupModalOpen(false)}
              >
                Đóng
              </button>
            </div>
          </div>
        )}
      </DashboardModal>
    </DashboardShell>
  );
}
