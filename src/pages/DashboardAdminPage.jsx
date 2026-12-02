import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardShell from "../components/DashboardShell";
import { LOGO_MARK } from "../components/ui";

export default function DashboardAdminPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [balanceEdits, setBalanceEdits] = useState({});
  const [discordUrl, setDiscordUrl] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState(false);

  const loadAdmin = async () => {
    try {
      const [meRes, ovRes] = await Promise.all([
        fetch("/api/topup"),
        fetch("/api/admin/overview"),
      ]);
      if (!meRes.ok) {
        navigate("/?modal=login");
        return;
      }
      const me = await meRes.json();
      setUser(me);
      if (me.role !== "admin" || !ovRes.ok) {
        navigate("/dashboard/client");
        return;
      }
      const ov = await ovRes.json();
      setOverview(ov);

      const bMap = {};
      for (const u of ov.users || []) bMap[u.id] = String(u.balance);
      setBalanceEdits(bMap);

      const sMap = {};
      for (const s of ov.settings || []) sMap[s.setting_key] = s.setting_value;
      setDiscordUrl(sMap.social_discord || "");
      setYoutubeUrl(sMap.social_youtube || "");
    } catch {
      navigate("/dashboard/client");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdmin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveUserBalance = async (uid) => {
    setBusy(true);
    setMsg({ type: "", text: "" });
    try {
      const res = await fetch(`/api/admin/users/${uid}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ balance: Number(balanceEdits[uid] || 0) }),
      });
      if (res.ok) {
        setMsg({ type: "success", text: "Đã cập nhật số dư tài khoản" });
        await loadAdmin();
      }
    } finally {
      setBusy(false);
    }
  };

  const approveOrder = async (oid) => {
    setBusy(true);
    setMsg({ type: "", text: "" });
    try {
      const res = await fetch(`/api/admin/topups/${oid}/approve`, { method: "POST" });
      if (res.ok) {
        setMsg({ type: "success", text: "Đã duyệt đơn nạp và cộng tiền" });
        await loadAdmin();
      }
    } finally {
      setBusy(false);
    }
  };

  const saveSettings = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg({ type: "", text: "" });
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          social_discord: discordUrl,
          social_youtube: youtubeUrl,
        }),
      });
      if (res.ok) {
        setMsg({ type: "success", text: "Đã lưu cài đặt trang chủ" });
      }
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <DashboardShell user={user} isAdmin active="admin">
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

  return (
    <DashboardShell user={user} isAdmin active="admin">
      <section className="gr-hero">
        <div className="gr-hero__content">
          <p className="gr-hero__eyebrow">Bảng quản trị hệ thống</p>
          <h1 className="gr-hero__title">
            Admin Control · <span className="gr-hero__name">{user?.username}</span>
          </h1>
          <p className="gr-hero__sub">
            Database SQL:{" "}
            <code className="gr-inline-code">{overview?.dbType?.toUpperCase() || "SQL"}</code> ·
            Quản lý tài khoản, duyệt nạp VietQR (SePay) và cấu hình trang chủ.
          </p>
        </div>
      </section>

      {msg.text && (
        <div
          className={`gr-alert ${msg.type === "error" ? "gr-alert--danger" : "gr-alert--success"}`}
          style={{ marginBottom: 16 }}
        >
          <i className={`fas ${msg.type === "error" ? "fa-circle-exclamation" : "fa-circle-check"}`} />
          <span className="gr-alert__text">{msg.text}</span>
        </div>
      )}

      <div className="gr-statgrid">
        <div className="gr-statcard gr-accent--purple">
          <div className="gr-statcard__icon">
            <i className="fas fa-users" />
          </div>
          <div>
            <p className="gr-statcard__label">Tài khoản</p>
            <p className="gr-statcard__value">{overview?.users?.length || 0}</p>
          </div>
        </div>
        <div className="gr-statcard gr-accent--gold">
          <div className="gr-statcard__icon">
            <i className="fas fa-qrcode" />
          </div>
          <div>
            <p className="gr-statcard__label">Đơn nạp VietQR</p>
            <p className="gr-statcard__value">{overview?.orders?.length || 0}</p>
          </div>
        </div>
        <div className="gr-statcard gr-accent--green">
          <div className="gr-statcard__icon">
            <i className="fas fa-shield-virus" />
          </div>
          <div>
            <p className="gr-statcard__label">Shield CDN Servers</p>
            <p className="gr-statcard__value">{overview?.shields?.length || 0}</p>
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gap: 16 }}>
        <section className="fx-section">
          <header className="fx-section__header">
            <div className="fx-section__icon">
              <i className="fas fa-users" />
            </div>
            <h2 className="fx-section__title">Quản lý người dùng (SQL Database)</h2>
          </header>
          <div className="fx-section__body">
            {(overview?.users || []).map((u) => (
              <div key={u.id} className="fx-row fx-row--static" style={{ flexWrap: "wrap", gap: 10 }}>
                <div className={`fx-row__icon ${u.role === "admin" ? "fx-row__icon--warn" : "fx-row__icon--info"}`}>
                  <i className={`fas ${u.role === "admin" ? "fa-crown" : "fa-user"}`} />
                </div>
                <div className="fx-row__body">
                  <div className="fx-row__title">
                    {u.username}
                    <span className={`fx-badge ${u.role === "admin" ? "fx-badge--warn" : "fx-badge--info"}`}>
                      {u.role}
                    </span>
                  </div>
                  <div className="fx-row__sub">{u.email}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <input
                    className="fx-input gr-mono"
                    style={{ width: 140, paddingLeft: 10 }}
                    type="number"
                    value={balanceEdits[u.id] ?? u.balance}
                    onChange={(e) =>
                      setBalanceEdits((prev) => ({ ...prev, [u.id]: e.target.value }))
                    }
                  />
                  <button
                    type="button"
                    className="fx-btn"
                    disabled={busy}
                    onClick={() => saveUserBalance(u.id)}
                  >
                    Lưu số dư
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="fx-section">
          <header className="fx-section__header">
            <div className="fx-section__icon">
              <i className="fas fa-qrcode" />
            </div>
            <h2 className="fx-section__title">Đơn nạp tiền SePay VietQR</h2>
          </header>
          <div className="fx-section__body">
            {!overview?.orders?.length ? (
              <div className="fx-empty" style={{ padding: "24px 16px" }}>
                <i className="fas fa-receipt" />
                <p>Chưa có đơn nạp tiền nào</p>
              </div>
            ) : (
              overview.orders.map((o) => (
                <div key={o.id} className="fx-row fx-row--static">
                  <div className={`fx-row__icon ${o.status === "PAID" ? "fx-row__icon--success" : "fx-row__icon--warn"}`}>
                    <i className={`fas ${o.status === "PAID" ? "fa-check" : "fa-clock"}`} />
                  </div>
                  <div className="fx-row__body">
                    <div className="fx-row__title">
                      {o.code} · {o.username || o.user_id}
                      <span className={`fx-badge ${o.status === "PAID" ? "fx-badge--success" : "fx-badge--warn"}`}>
                        {o.status}
                      </span>
                    </div>
                    <div className="fx-row__sub">
                      {Number(o.amount).toLocaleString("vi-VN")}đ ·{" "}
                      {new Date(o.created_at).toLocaleString("vi-VN")}
                    </div>
                  </div>
                  {o.status !== "PAID" && (
                    <button
                      type="button"
                      className="fx-btn"
                      disabled={busy}
                      onClick={() => approveOrder(o.id)}
                    >
                      Duyệt &amp; Cộng tiền
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </section>

        <section className="fx-section">
          <header className="fx-section__header">
            <div className="fx-section__icon">
              <i className="fas fa-sliders" />
            </div>
            <h2 className="fx-section__title">Cài đặt liên kết Landing Page</h2>
          </header>
          <form className="fx-section__body fx-section__body--padded gm-form" onSubmit={saveSettings}>
            <div>
              <label className="fx-label" htmlFor="adm-discord">
                Discord URL
              </label>
              <input
                id="adm-discord"
                className="fx-input"
                style={{ paddingLeft: 12 }}
                value={discordUrl}
                onChange={(e) => setDiscordUrl(e.target.value)}
              />
            </div>
            <div>
              <label className="fx-label" htmlFor="adm-yt">
                YouTube URL
              </label>
              <input
                id="adm-yt"
                className="fx-input"
                style={{ paddingLeft: 12 }}
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
              />
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button type="submit" className="fx-btn" disabled={busy}>
                <i className="fas fa-check" />
                Lưu cài đặt
              </button>
            </div>
          </form>
        </section>
      </div>
    </DashboardShell>
  );
}
