import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardShell, { DashboardModal } from "../components/DashboardShell";
import { LOGO_MARK, useCopy } from "../components/ui";

function formatPreviewSlug(raw, name) {
  const src = (raw || name || "sharkcity")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);
  return src || "auto";
}

export default function DashboardShieldPage() {
  const navigate = useNavigate();
  const { copied, copy } = useCopy();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [liveProxy, setLiveProxy] = useState(false);
  const [dbType, setDbType] = useState("");
  const [servers, setServers] = useState([]);
  const [balance, setBalance] = useState(0);
  const [monthlyPrice, setMonthlyPrice] = useState(299000);
  const [limit, setLimit] = useState(10);
  const [selectedId, setSelectedId] = useState(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [originHost, setOriginHost] = useState("");
  const [originPort, setOriginPort] = useState("30120");
  const [originProto, setOriginProto] = useState("http");

  const [editHost, setEditHost] = useState("");
  const [editPort, setEditPort] = useState("30120");
  const [editProto, setEditProto] = useState("http");

  const [resourceInput, setResourceInput] = useState("grand_vehicles");
  const [resourceAlgo, setResourceAlgo] = useState("chacha20-poly1305");
  const [resourceKeyInfo, setResourceKeyInfo] = useState(null);
  const [encryptAll, setEncryptAll] = useState(true);
  const [fileEncryptResult, setFileEncryptResult] = useState(null);
  const [luaInput, setLuaInput] = useState(
    'CreateThread(function()\n  TriggerServerEvent("grandrp:claimDailyReward", 25000)\nend)'
  );
  const [luaOutput, setLuaOutput] = useState("");
  const [launcherSession, setLauncherSession] = useState(null);

  const [alertMsg, setAlertMsg] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState(false);

  const loadAll = async () => {
    try {
      const [userRes, shieldRes] = await Promise.all([
        fetch("/api/topup"),
        fetch("/api/shield"),
      ]);
      if (!userRes.ok || !shieldRes.ok) {
        navigate("/?modal=login");
        return;
      }
      const userData = await userRes.json();
      const shieldData = await shieldRes.json();
      setUser(userData);
      setLiveProxy(Boolean(shieldData.liveProxy));
      setDbType(shieldData.dbType || "");
      setBalance(shieldData.balance ?? userData.balance ?? 0);
      setMonthlyPrice(shieldData.monthlyPrice ?? 299000);
      setLimit(shieldData.limit ?? 10);
      const list = shieldData.servers || [];
      setServers(list);
      if (list.length > 0 && !selectedId) {
        setSelectedId(list[0].id);
      }
    } catch {
      navigate("/?modal=login");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected = servers.find((s) => s.id === selectedId) || null;

  useEffect(() => {
    if (selected) {
      setEditHost(selected.originHost || "");
      setEditPort(selected.originPort || "30120");
      setEditProto(selected.originProto || "http");
      setResourceKeyInfo(null);
      setLauncherSession(null);
    }
  }, [selected]);

  const deriveResourceKey = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setBusy(true);
    setAlertMsg({ type: "", text: "" });
    try {
      const res = await fetch(`/api/shield/${selected.id}/resource-key`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceName: resourceInput, algo: resourceAlgo }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAlertMsg({ type: "error", text: json.error || "Không thể sinh khóa resource" });
        return;
      }
      setResourceKeyInfo(json);
    } catch {
      setAlertMsg({ type: "error", text: "Cần chạy shield-proxy để sinh khóa resource" });
    } finally {
      setBusy(false);
    }
  };

  const handleEncryptUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !selected) return;
    setBusy(true);
    setAlertMsg({ type: "", text: "" });
    try {
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result || "");
          const idx = result.indexOf(",");
          resolve(idx >= 0 ? result.slice(idx + 1) : result);
        };
        reader.onerror = () => reject(new Error("File read failed"));
        reader.readAsDataURL(file);
      });

      const res = await fetch(`/api/shield/${selected.id}/encrypt-file`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: file.name,
          base64,
          resourceName: resourceInput,
          algo: resourceAlgo,
          encryptAll,
        }),
      });
      const json = await res.json();
      setFileEncryptResult(json);
    } catch {
      setAlertMsg({ type: "error", text: "Cần chạy backend để mã hóa file" });
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  };

  const downloadEncryptedFile = () => {
    if (!fileEncryptResult?.encryptedData) return;
    const link = document.createElement("a");
    link.href = `data:application/octet-stream;base64,${fileEncryptResult.encryptedData}`;
    link.download = `encrypted_${fileEncryptResult.fileName}`;
    link.click();
  };

  const handleObfuscateLua = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setBusy(true);
    setAlertMsg({ type: "", text: "" });
    try {
      const res = await fetch(`/api/shield/${selected.id}/obfuscate-lua`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: luaInput, level: "high" }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAlertMsg({ type: "error", text: json.error || "Không thể mã hóa Lua" });
        return;
      }
      setLuaOutput(json.obfuscated || "");
    } catch {
      setAlertMsg({ type: "error", text: "Cần chạy backend để mã hóa Lua" });
    } finally {
      setBusy(false);
    }
  };

  const issueLauncherToken = async () => {
    if (!selected || !user) return;
    setBusy(true);
    setAlertMsg({ type: "", text: "" });
    try {
      const res = await fetch("/api/launcher/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: selected.code,
          username: user.username || user.name,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAlertMsg({ type: "error", text: json.error || "Không thể cấp Launcher token" });
        return;
      }
      setLauncherSession(json);
    } catch {
      setAlertMsg({ type: "error", text: "Cần chạy shield-proxy để cấp Launcher token" });
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setAlertMsg({ type: "", text: "" });
    setBusy(true);
    try {
      const res = await fetch("/api/shield", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          code,
          originHost,
          originPort,
          originProto,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAlertMsg({ type: "error", text: json.error || "Không thể tạo Shield server" });
        return;
      }
      setServers((prev) => [json.server, ...prev]);
      setBalance(json.balance);
      setUser((prev) => (prev ? { ...prev, balance: json.balance } : prev));
      setSelectedId(json.server.id);
      setCreateOpen(false);
      setName("");
      setCode("");
      setOriginHost("");
      setOriginPort("30120");
      setOriginProto("http");
    } catch {
      setAlertMsg({ type: "error", text: "Đã xảy ra lỗi khi tạo server" });
    } finally {
      setBusy(false);
    }
  };

  const patchServer = async (id, payload, successText) => {
    setBusy(true);
    setAlertMsg({ type: "", text: "" });
    try {
      const res = await fetch(`/api/shield/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setAlertMsg({ type: "error", text: json.error || "Cập nhật thất bại" });
        return;
      }
      setServers((prev) => prev.map((s) => (s.id === id ? json.server : s)));
      if (successText) {
        setAlertMsg({ type: "success", text: successText });
      }
    } catch {
      setAlertMsg({ type: "error", text: "Đã xảy ra lỗi" });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/shield/${id}`, { method: "DELETE" });
      if (res.ok) {
        const next = servers.filter((s) => s.id !== id);
        setServers(next);
        setSelectedId(next[0]?.id || null);
      }
    } finally {
      setBusy(false);
    }
  };

  const testAntiDump = async () => {
    if (!selected) return;
    setBusy(true);
    setAlertMsg({ type: "", text: "" });
    try {
      const res = await fetch(`/t/${selected.code}/files/es_extended/client/main.lua`);
      if (res.status === 403 || res.status === 429) {
        const data = await res.json().catch(() => ({}));
        setAlertMsg({
          type: "success",
          text: `Anti-Dump đã chặn thành công (${res.status}): ${data.reason || "Blocked"}`,
        });
        await loadAll();
      } else {
        setAlertMsg({
          type: "error",
          text: liveProxy
            ? `Request không bị chặn (HTTP ${res.status})`
            : "Proxy chưa chạy — hãy chạy `npm run dev` hoặc `npm run server` để test chặn thật.",
        });
      }
    } catch {
      setAlertMsg({ type: "error", text: "Không thể kết nối tới Shield Proxy" });
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <DashboardShell user={user} isAdmin={user?.role === "admin"} active="shield">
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

  const previewSlug = formatPreviewSlug(code, name);
  const cfgSnippet = selected
    ? `set adhesive_cdnKey "${selected.cdnKey}"\nfileserver_add ".*" "${selected.cdnUrl}"`
    : "";

  return (
    <DashboardShell
      user={user}
      isAdmin={user?.role === "admin"}
      active="shield"
      tenant={selected?.code}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 14,
        }}
      >
        <p style={{ margin: 0, fontSize: 13.5, color: "var(--fx-text-muted)", display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span>
            Quản lý anti-dump CDN, server origin, cấu hình{" "}
            <code className="gr-inline-code">server.cfg</code> và thống kê block.
          </span>
          <span className={`fx-badge ${liveProxy ? "fx-badge--success" : "fx-badge--warn"}`}>
            <i className={`fas ${liveProxy ? "fa-bolt" : "fa-flask"}`} />
            {liveProxy ? "Live Anti-Dump Proxy" : "Demo Mode"}
          </span>
        </p>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            className="fx-btn fx-btn--ghost"
            onClick={() => setGuideOpen(true)}
          >
            <i className="fas fa-book" aria-hidden="true" />
            Hướng dẫn
          </button>
          <button
            type="button"
            className="fx-btn"
            onClick={() => {
              setAlertMsg({ type: "", text: "" });
              setCreateOpen(true);
            }}
          >
            <i className="fas fa-plus" aria-hidden="true" />
            Server mới
          </button>
        </div>
      </div>

      <section className="gr-hero gr-hero--shield">
        <div className="gr-hero__content">
          <p className="gr-hero__eyebrow">Anti-Dump &amp; Resource Cache</p>
          <h1 className="gr-hero__title">GrandRP Shield CDN</h1>
          <p className="gr-hero__sub">
            Cấu hình 2 dòng trong <code className="gr-inline-code">server.cfg</code>, tự tạo URL{" "}
            <code className="gr-inline-code">/files</code> riêng và khóa{" "}
            <code className="gr-inline-code">adhesive_cdnKey</code>, cache tài nguyên FiveM và chặn
            request dump trước khi chạm origin.
          </p>
        </div>
      </section>

      {dbType === "sqlite" && typeof window !== "undefined" && !window.location.hostname.includes("localhost") && !window.location.hostname.includes("127.0.0.1") && (
        <div className="gr-alert gr-alert--danger" style={{ marginBottom: 16 }}>
          <i className="fas fa-triangle-exclamation" aria-hidden="true" />
          <span className="gr-alert__text">
            <strong>Cảnh báo lưu trữ tạm trên Vercel:</strong> Bạn chưa gắn biến{" "}
            <code className="gr-inline-code">DATABASE_URL</code> (PostgreSQL Neon / Supabase), nên dữ
            liệu đang lưu vào <code className="gr-inline-code">/tmp/grandrp.db</code> và sẽ tự mất khi
            reload / serverless cold-start.
          </span>
        </div>
      )}

      <div className="gr-statgrid">
        <div className="gr-statcard gr-accent--gold">
          <div className="gr-statcard__icon">
            <i className="fas fa-wallet" />
          </div>
          <div className="gr-statcard__text">
            <p className="gr-statcard__label">Số dư</p>
            <p className="gr-statcard__value">{balance.toLocaleString("vi-VN")}đ</p>
          </div>
          <button
            type="button"
            className="gr-statcard__link"
            onClick={() => navigate("/dashboard/client")}
          >
            Nạp thêm →
          </button>
        </div>

        <div className="gr-statcard gr-accent--purple">
          <div className="gr-statcard__icon">
            <i className="fas fa-calendar-check" />
          </div>
          <div className="gr-statcard__text">
            <p className="gr-statcard__label">Chi phí / tháng</p>
            <p className="gr-statcard__value">{monthlyPrice.toLocaleString("vi-VN")}đ</p>
          </div>
        </div>

        <div className="gr-statcard gr-accent--green">
          <div className="gr-statcard__icon">
            <i className="fas fa-server" />
          </div>
          <div className="gr-statcard__text">
            <p className="gr-statcard__label">Servers</p>
            <p className="gr-statcard__value">
              {servers.length} / {limit}
            </p>
          </div>
        </div>
      </div>

      <div className="gr-shield">
        <section className="fx-section gr-shield__list">
          <header className="fx-section__header">
            <div className="fx-section__icon">
              <i className="fas fa-shield-virus" />
            </div>
            <h2 className="fx-section__title">Danh sách Shield ({servers.length})</h2>
          </header>
          <div className="fx-section__body">
            {servers.length === 0 ? (
              <div className="fx-empty gr-shield__empty">
                <i className="fas fa-shield-halved" />
                <p>Chưa có server Shield nào</p>
                <span>Tạo server đầu tiên để nhận CDN URL và khóa adhesive_cdnKey.</span>
                <button
                  type="button"
                  className="fx-btn"
                  onClick={() => setCreateOpen(true)}
                >
                  <i className="fas fa-plus" />
                  Tạo Shield mới
                </button>
              </div>
            ) : (
              servers.map((srv) => {
                const active = srv.id === selected?.id;
                return (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => {
                      setAlertMsg({ type: "", text: "" });
                      setSelectedId(srv.id);
                    }}
                    className={`fx-row gr-shield__tenant${active ? " is-active" : ""}`}
                  >
                    <div
                      className={`fx-row__icon ${
                        srv.status === "ACTIVE" ? "fx-row__icon--success" : "fx-row__icon--warn"
                      }`}
                    >
                      <i className="fas fa-shield-virus" />
                    </div>
                    <div className="fx-row__body">
                      <div className="fx-row__title gr-shield__name">
                        {srv.name}
                        <span
                          className={`fx-badge ${
                            srv.status === "ACTIVE" ? "fx-badge--success" : "fx-badge--warn"
                          }`}
                        >
                          {srv.status}
                        </span>
                      </div>
                      <div className="fx-row__sub gr-shield__sub">
                        <span className="gr-mono">{srv.cdnHost}</span>
                        <span>
                          {srv.originHost}:{srv.originPort}
                        </span>
                      </div>
                    </div>
                    <div className="fx-row__meta">
                      <p className="fx-row__meta-strong gr-nowrap">
                        {srv.monthlyFee.toLocaleString("vi-VN")}đ/tháng
                      </p>
                    </div>
                    <i className="fas fa-chevron-right fx-row__chevron" />
                  </button>
                );
              })
            )}
          </div>
        </section>

        <div className="gr-shield__detail">
          {!selected ? (
            <section className="fx-section">
              <div className="fx-empty gr-shield__placeholder">
                <i className="fas fa-shield-halved" />
                <p>Chọn server để xem chi tiết</p>
                <span>
                  Chọn một server ở cột bên trái để lấy cấu hình <code className="gr-inline-code">server.cfg</code>,
                  khóa <code className="gr-inline-code">adhesive_cdnKey</code> và thống kê anti-dump.
                </span>
              </div>
            </section>
          ) : (
            <section className="gr-panel gr-fade" key={selected.id}>
              <header className="gr-panel__head">
                <div className="gr-panel__head-icon">
                  <i className="fas fa-shield-virus" />
                </div>
                <div className="gr-shield__head-text">
                  <h2 className="gr-panel__title">
                    {selected.name}{" "}
                    <span
                      className={`fx-badge ${
                        selected.status === "ACTIVE" ? "fx-badge--success" : "fx-badge--warn"
                      }`}
                    >
                      {selected.status}
                    </span>
                  </h2>
                  <p className="gr-panel__desc gr-mono">{selected.cdnUrl}</p>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="fx-btn fx-btn--ghost"
                    disabled={busy}
                    onClick={() =>
                      patchServer(
                        selected.id,
                        { status: selected.status === "ACTIVE" ? "PAUSED" : "ACTIVE" },
                        selected.status === "ACTIVE" ? "Đã tạm ngưng Shield" : "Đã kích hoạt lại Shield"
                      )
                    }
                  >
                    <i
                      className={`fas ${selected.status === "ACTIVE" ? "fa-pause" : "fa-play"}`}
                    />
                    {selected.status === "ACTIVE" ? "Tạm ngưng" : "Kích hoạt"}
                  </button>
                  <button
                    type="button"
                    className="fx-btn fx-btn--danger"
                    disabled={busy}
                    onClick={() => handleDelete(selected.id)}
                  >
                    <i className="fas fa-trash" />
                    Xoá
                  </button>
                </div>
              </header>

              <div className="gr-panel__body" style={{ display: "grid", gap: 16 }}>
                {alertMsg.text && (
                  <div
                    className={`gr-alert ${
                      alertMsg.type === "error" ? "gr-alert--danger" : "gr-alert--success"
                    }`}
                    role={alertMsg.type === "error" ? "alert" : "status"}
                  >
                    <i
                      className={`fas ${
                        alertMsg.type === "error" ? "fa-circle-exclamation" : "fa-circle-check"
                      }`}
                    />
                    <span className="gr-alert__text">{alertMsg.text}</span>
                  </div>
                )}

                <div>
                  <p className="gr-shield__label">
                    <i className="fas fa-terminal" />
                    Dán 2 dòng này vào cuối file <code className="gr-inline-code">server.cfg</code>
                  </p>
                  <div className="gr-code">
                    <pre>{cfgSnippet}</pre>
                    <button
                      type="button"
                      className="gr-code__copy"
                      onClick={() => copy(cfgSnippet)}
                    >
                      <i className={`fas ${copied === cfgSnippet ? "fa-check" : "fa-copy"}`} />
                      {copied === cfgSnippet ? "Đã chép" : "Sao chép"}
                    </button>
                  </div>
                </div>

                <div className="gr-cols">
                  <section className="fx-section">
                    <header className="fx-section__header">
                      <div className="fx-section__icon">
                        <i className="fas fa-key" />
                      </div>
                      <h3 className="fx-section__title">URL CDN &amp; adhesive_cdnKey</h3>
                      <button
                        type="button"
                        className="fx-section__action"
                        disabled={busy}
                        onClick={() =>
                          patchServer(
                            selected.id,
                            { rotateKey: true },
                            "Đã tạo khóa adhesive_cdnKey mới"
                          )
                        }
                      >
                        <i className="fas fa-rotate" />
                        Đổi key
                      </button>
                    </header>
                    <div className="fx-section__body">
                      <button
                        type="button"
                        className="fx-row"
                        onClick={() => copy(selected.cdnUrl)}
                      >
                        <div className="fx-row__icon fx-row__icon--info">
                          <i className="fas fa-link" />
                        </div>
                        <div className="fx-row__body">
                          <div className="fx-row__title">URL đích (fileserver_add)</div>
                          <div className="fx-row__sub gr-mono">{selected.cdnUrl}</div>
                        </div>
                        <div className="fx-row__meta">
                          <p className="fx-row__meta-strong">
                            {copied === selected.cdnUrl ? "Đã chép" : "Sao chép"}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        className="fx-row"
                        onClick={() => copy(selected.cdnKey)}
                      >
                        <div className="fx-row__icon fx-row__icon--warn">
                          <i className="fas fa-key" />
                        </div>
                        <div className="fx-row__body">
                          <div className="fx-row__title">Khóa adhesive_cdnKey</div>
                          <div className="fx-row__sub gr-mono">{selected.cdnKey}</div>
                        </div>
                        <div className="fx-row__meta">
                          <p className="fx-row__meta-strong">
                            {copied === selected.cdnKey ? "Đã chép" : "Sao chép"}
                          </p>
                        </div>
                      </button>
                    </div>
                  </section>

                  <section className="fx-section">
                    <header className="fx-section__header">
                      <div className="fx-section__icon">
                        <i className="fas fa-server" />
                      </div>
                      <h3 className="fx-section__title">Cấu hình Origin FXServer</h3>
                    </header>
                    <form
                      className="fx-section__body fx-section__body--padded gm-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        patchServer(
                          selected.id,
                          {
                            originHost: editHost,
                            originPort: editPort,
                            originProto: editProto,
                          },
                          "Đã cập nhật Origin FXServer"
                        );
                      }}
                    >
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 90px 92px", gap: 8 }}>
                        <div>
                          <label className="fx-label" htmlFor="edit-host">
                            Origin Host
                          </label>
                          <input
                            id="edit-host"
                            className="fx-input gr-mono"
                            style={{ paddingLeft: 12 }}
                            value={editHost}
                            onChange={(e) => setEditHost(e.target.value)}
                            required
                          />
                        </div>
                        <div>
                          <label className="fx-label" htmlFor="edit-port">
                            Port
                          </label>
                          <input
                            id="edit-port"
                            className="fx-input gr-mono"
                            style={{ paddingLeft: 12 }}
                            value={editPort}
                            onChange={(e) => setEditPort(e.target.value)}
                            required
                          />
                        </div>
                        <div>
                          <label className="fx-label" htmlFor="edit-proto">
                            Proto
                          </label>
                          <select
                            id="edit-proto"
                            className="fx-input"
                            style={{ paddingLeft: 10 }}
                            value={editProto}
                            onChange={(e) => setEditProto(e.target.value)}
                          >
                            <option value="http">http</option>
                            <option value="https">https</option>
                          </select>
                        </div>
                      </div>
                      <div style={{ display: "flex", justifyContent: "flex-end" }}>
                        <button type="submit" className="fx-btn" disabled={busy}>
                          <i className="fas fa-check" />
                          Lưu Origin
                        </button>
                      </div>
                    </form>
                  </section>
                </div>

                <div className="gr-shield__stats">
                  <div className="gr-shield__stat">
                    <p>Requests hợp lệ (Cache)</p>
                    <strong>{(selected.validRequests ?? 0).toLocaleString("vi-VN")}</strong>
                  </div>
                  <div className="gr-shield__stat gr-shield__stat--danger">
                    <p>Đã chặn Anti-Dump</p>
                    <strong>{(selected.blockedRequests ?? 0).toLocaleString("vi-VN")}</strong>
                  </div>
                  <div className="gr-shield__stat">
                    <p>Tỷ lệ Cache Hit</p>
                    <strong>{selected.cacheHitRate ?? 100}%</strong>
                  </div>
                </div>

                <section className="fx-section">
                  <header className="fx-section__header">
                    <div className="fx-section__icon">
                      <i className="fas fa-shield-halved" />
                    </div>
                    <h3 className="fx-section__title">Bảo vệ Anti-Dump &amp; Bộ nhớ đệm</h3>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        type="button"
                        className="fx-section__action"
                        disabled={busy}
                        onClick={() =>
                          patchServer(selected.id, { clearCache: true }, "Đã xoá toàn bộ cache")
                        }
                      >
                        <i className="fas fa-broom" />
                        Xoá Cache
                      </button>
                      <button
                        type="button"
                        className="fx-section__action"
                        disabled={busy}
                        onClick={testAntiDump}
                      >
                        <i className="fas fa-vial" />
                        Test giả lập Dump
                      </button>
                    </div>
                  </header>
                  <div className="fx-section__body">
                    <button
                      type="button"
                      className="fx-row"
                      disabled={busy}
                      onClick={() =>
                        patchServer(
                          selected.id,
                          { strictMode: selected.strictMode === false },
                          selected.strictMode === false
                            ? "Đã bật lọc CitizenFX User-Agent"
                            : "Đã tắt lọc CitizenFX User-Agent"
                        )
                      }
                    >
                      <div
                        className={`fx-row__icon ${
                          selected.strictMode !== false ? "fx-row__icon--success" : "fx-row__icon--warn"
                        }`}
                      >
                        <i className="fas fa-user-secret" />
                      </div>
                      <div className="fx-row__body">
                        <div className="fx-row__title">
                          Chặn trình duyệt &amp; Tool Dump (CitizenFX UA Only)
                          <span
                            className={`fx-badge ${
                              selected.strictMode !== false ? "fx-badge--success" : "fx-badge--warn"
                            }`}
                          >
                            {selected.strictMode !== false ? "ĐANG BẬT" : "TẮT"}
                          </span>
                        </div>
                        <div className="fx-row__sub">
                          Chặn mọi request từ trình duyệt, curl, python, scraper không phải FiveM Client.
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      className="fx-row"
                      disabled={busy}
                      onClick={() =>
                        patchServer(
                          selected.id,
                          { allowlistMode: !selected.allowlistMode },
                          !selected.allowlistMode
                            ? "Đã bật xác thực IP đang kết nối FXServer"
                            : "Đã tắt xác thực IP FXServer"
                        )
                      }
                    >
                      <div
                        className={`fx-row__icon ${
                          selected.allowlistMode ? "fx-row__icon--success" : "fx-row__icon--info"
                        }`}
                      >
                        <i className="fas fa-network-wired" />
                      </div>
                      <div className="fx-row__body">
                        <div className="fx-row__title">
                          Xác thực IP người chơi đang vào game (FXServer Sync)
                          <span
                            className={`fx-badge ${
                              selected.allowlistMode ? "fx-badge--success" : "fx-badge--info"
                            }`}
                          >
                            {selected.allowlistMode ? "STRICT" : "TÙY CHỌN"}
                          </span>
                        </div>
                        <div className="fx-row__sub">
                          Chỉ IP đang kết nối vào FXServer (qua resource{" "}
                          <code className="gr-inline-code">grandrp_shield</code>) mới được tải{" "}
                          <code className="gr-inline-code">/files/*</code>.
                          {selected.syncSecret && (
                            <>
                              {" "}
                              Secret: <code className="gr-inline-code">{selected.syncSecret}</code>
                            </>
                          )}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      className="fx-row"
                      disabled={busy}
                      onClick={() =>
                        patchServer(
                          selected.id,
                          { requireCitizenToken: !selected.requireCitizenToken },
                          !selected.requireCitizenToken
                            ? "Đã bật bắt buộc X-Citizen-Token (FiveM / Launcher)"
                            : "Đã tắt bắt buộc X-Citizen-Token"
                        )
                      }
                    >
                      <div
                        className={`fx-row__icon ${
                          selected.requireCitizenToken ? "fx-row__icon--success" : "fx-row__icon--warn"
                        }`}
                      >
                        <i className="fas fa-key" />
                      </div>
                      <div className="fx-row__body">
                        <div className="fx-row__title">
                          Bắt buộc <code className="gr-inline-code">X-Citizen-Token</code> (Launcher Session)
                          <span
                            className={`fx-badge ${
                              selected.requireCitizenToken ? "fx-badge--success" : "fx-badge--warn"
                            }`}
                          >
                            {selected.requireCitizenToken ? "BẮT BUỘC" : "TẮT"}
                          </span>
                        </div>
                        <div className="fx-row__sub">
                          Từ chối mọi kết nối không có <code className="gr-inline-code">unlockToken</code>{" "}
                          ngắn hạn từ <code className="gr-inline-code">POST /api/launcher/session</code>.
                        </div>
                      </div>
                    </button>
                  </div>
                </section>

                <div className="gr-cols">
                  <section className="fx-section">
                    <header className="fx-section__header">
                      <div className="fx-section__icon">
                        <i className="fas fa-lock" />
                      </div>
                      <h3 className="fx-section__title">Mã hóa từng Resource (AES-256-GCM)</h3>
                    </header>
                    <form
                      className="fx-section__body fx-section__body--padded gm-form"
                      onSubmit={deriveResourceKey}
                    >
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <input
                          className="fx-input gr-mono"
                          style={{ paddingLeft: 12, flex: 1, minWidth: 140 }}
                          value={resourceInput}
                          onChange={(e) => setResourceInput(e.target.value)}
                          placeholder="Tên resource (vd: grand_vehicles)"
                          required
                        />
                        <select
                          className="fx-input"
                          style={{ paddingLeft: 10, width: 170 }}
                          value={resourceAlgo}
                          onChange={(e) => setResourceAlgo(e.target.value)}
                        >
                          <option value="chacha20-poly1305">ChaCha20-Poly1305</option>
                          <option value="aes-256-gcm">AES-256-GCM</option>
                        </select>
                        <button type="submit" className="fx-btn" disabled={busy}>
                          <i className="fas fa-key" />
                          Sinh khóa
                        </button>
                      </div>
                      {resourceKeyInfo && (
                        <div className="gr-code" style={{ padding: 12 }}>
                          <pre style={{ fontSize: 12 }}>
                            {`Key (${resourceKeyInfo.algorithm}): ${resourceKeyInfo.resourceKey}\nCLI: ${resourceKeyInfo.cliCommand}`}
                          </pre>
                          <button
                            type="button"
                            className="gr-code__copy"
                            onClick={() => copy(resourceKeyInfo.cliCommand)}
                          >
                            <i className={`fas ${copied === resourceKeyInfo.cliCommand ? "fa-check" : "fa-copy"}`} />
                            {copied === resourceKeyInfo.cliCommand ? "Đã chép" : "Chép CLI"}
                          </button>
                        </div>
                      )}
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                        <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, cursor: "pointer" }}>
                          <input
                            type="checkbox"
                            checked={encryptAll}
                            onChange={(e) => setEncryptAll(e.target.checked)}
                          />
                          <span>Mã hóa cả binary (.rpf, .yft, .ytd...)</span>
                        </label>
                        <label className="fx-btn fx-btn--ghost" style={{ cursor: "pointer" }}>
                          <i className="fas fa-upload" />
                          Chọn file để mã hóa
                          <input type="file" hidden onChange={handleEncryptUpload} disabled={busy} />
                        </label>
                      </div>
                      {fileEncryptResult && (
                        <div
                          className={`gr-alert ${
                            fileEncryptResult.success ? "gr-alert--success" : "gr-alert--danger"
                          }`}
                          style={{ margin: 0 }}
                        >
                          <i
                            className={`fas ${
                              fileEncryptResult.success ? "fa-circle-check" : "fa-circle-exclamation"
                            }`}
                          />
                          <div className="gr-alert__text">
                            {fileEncryptResult.success ? (
                              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                                <span>
                                  <strong>{fileEncryptResult.fileName}</strong> ({fileEncryptResult.originalSize}B →{" "}
                                  {fileEncryptResult.encryptedSize}B · Header{" "}
                                  <code className="gr-inline-code">{fileEncryptResult.header}</code>)
                                </span>
                                <button
                                  type="button"
                                  className="fx-section__action"
                                  onClick={downloadEncryptedFile}
                                >
                                  <i className="fas fa-download" />
                                  Tải file đã mã hóa
                                </button>
                              </div>
                            ) : (
                              <span>
                                Bỏ qua: {fileEncryptResult.reason || fileEncryptResult.error}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </form>
                  </section>

                  <section className="fx-section">
                    <header className="fx-section__header">
                      <div className="fx-section__icon">
                        <i className="fas fa-rocket" />
                      </div>
                      <h3 className="fx-section__title">Launcher Connect Token</h3>
                      <button
                        type="button"
                        className="fx-section__action"
                        disabled={busy}
                        onClick={issueLauncherToken}
                      >
                        <i className="fas fa-bolt" />
                        Cấp unlockToken
                      </button>
                    </header>
                    <div className="fx-section__body fx-section__body--padded">
                      {!launcherSession ? (
                        <p className="fx-hint" style={{ margin: 0 }}>
                          Endpoint <code className="gr-inline-code">POST /api/launcher/session</code>{" "}
                          cấp <code className="gr-inline-code">unlockToken</code> gắn với tài khoản &amp; IP
                          người chơi khi bấm Connect trên Launcher.
                        </p>
                      ) : (
                        <div className="gr-code" style={{ padding: 12 }}>
                          <pre style={{ fontSize: 12 }}>
                            {`User: ${launcherSession.username} (${launcherSession.ip})\nHeader: X-Citizen-Token: ${launcherSession.unlockToken}`}
                          </pre>
                          <button
                            type="button"
                            className="gr-code__copy"
                            onClick={() => copy(launcherSession.unlockToken)}
                          >
                            <i className={`fas ${copied === launcherSession.unlockToken ? "fa-check" : "fa-copy"}`} />
                            {copied === launcherSession.unlockToken ? "Đã chép" : "Chép Token"}
                          </button>
                        </div>
                      )}
                    </div>
                  </section>
                </div>

                <section className="fx-section">
                  <header className="fx-section__header">
                    <div className="fx-section__icon">
                      <i className="fas fa-code" />
                    </div>
                    <h3 className="fx-section__title">
                      Lua Obfuscator (RC4 String Pool · Chạy trực tiếp FiveM 5.4)
                    </h3>
                  </header>
                  <form
                    className="fx-section__body fx-section__body--padded gm-form"
                    onSubmit={handleObfuscateLua}
                  >
                    <textarea
                      className="fx-input gr-mono"
                      rows={4}
                      style={{ padding: 12, height: "auto", resize: "vertical" }}
                      value={luaInput}
                      onChange={(e) => setLuaInput(e.target.value)}
                      placeholder="Dán code client .lua vào đây..."
                      required
                    />
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <span className="fx-hint" style={{ margin: 0 }}>
                        CLI hàng loạt:{" "}
                        <code className="gr-inline-code">
                          node server/resource-crypt.js obfuscate ./resources/my_res ./dist/my_res
                        </code>
                      </span>
                      <button type="submit" className="fx-btn" disabled={busy}>
                        <i className="fas fa-shield-halved" />
                        Mã hóa Lua
                      </button>
                    </div>
                    {luaOutput && (
                      <div className="gr-code" style={{ padding: 12 }}>
                        <pre style={{ fontSize: 11.5, maxHeight: 220, overflowY: "auto" }}>
                          {luaOutput}
                        </pre>
                        <button
                          type="button"
                          className="gr-code__copy"
                          onClick={() => copy(luaOutput)}
                        >
                          <i className={`fas ${copied === luaOutput ? "fa-check" : "fa-copy"}`} />
                          {copied === luaOutput ? "Đã chép" : "Sao chép"}
                        </button>
                      </div>
                    )}
                  </form>
                </section>

                <section className="fx-section">
                  <header className="fx-section__header">
                    <div className="fx-section__icon">
                      <i className="fas fa-ban" />
                    </div>
                    <h3 className="fx-section__title">Request dump bị chặn gần đây</h3>
                  </header>
                  <div className="fx-section__body">
                    {!selected.recentBlocks || selected.recentBlocks.length === 0 ? (
                      <div className="fx-empty" style={{ padding: "28px 16px" }}>
                        <i className="fas fa-shield-check" />
                        <p>Chưa ghi nhận request bất thường nào</p>
                      </div>
                    ) : (
                      <div className="gr-shield__table">
                        <table className="fx-app-table" style={{ width: "100%", borderCollapse: "collapse" }}>
                          <thead>
                            <tr>
                              <th>IP</th>
                              <th className="gr-shield__col-url">Đường dẫn</th>
                              <th>Lý do</th>
                              <th>Thời gian</th>
                            </tr>
                          </thead>
                          <tbody>
                            {selected.recentBlocks.map((blk) => (
                              <tr key={blk.id}>
                                <td className="gr-mono gr-shield__ip">{blk.ip}</td>
                                <td className="gr-mono gr-shield__col-url">{blk.path}</td>
                                <td>{blk.reason}</td>
                                <td className="gr-shield__time">
                                  {new Date(blk.createdAt).toLocaleString("vi-VN", {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                    day: "2-digit",
                                    month: "2-digit",
                                  })}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </section>
              </div>
            </section>
          )}
        </div>
      </div>

      <DashboardModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tạo Shield mới"
      >
        {alertMsg.text && createOpen && (
          <div className="gr-alert gr-alert--danger" role="alert">
            <i className="fas fa-circle-exclamation" aria-hidden="true" />
            <span className="gr-alert__text">{alertMsg.text}</span>
          </div>
        )}
        <form onSubmit={handleCreate} className="gm-form">
          <div>
            <label className="fx-label" htmlFor="sh-name">
              Tên server
            </label>
            <input
              id="sh-name"
              className="fx-input"
              style={{ paddingLeft: 14 }}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="SharkCITY"
              required
            />
          </div>

          <div>
            <label className="fx-label" htmlFor="sh-code">
              Code (Subdomain)
            </label>
            <p className="fx-hint" style={{ marginTop: 0, marginBottom: 6 }}>
              URL sẽ là: <span className="gr-mono">https://grandrp-vn.vercel.app/t/{previewSlug}/files</span>, để trống
              nếu muốn tự sinh
            </p>
            <input
              id="sh-code"
              className="fx-input gr-mono"
              style={{ paddingLeft: 14 }}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="sharkcity"
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 90px 92px", gap: 8 }}>
            <div>
              <label className="fx-label" htmlFor="sh-host">
                Origin Host
              </label>
              <input
                id="sh-host"
                className="fx-input gr-mono"
                style={{ paddingLeft: 14 }}
                value={originHost}
                onChange={(e) => setOriginHost(e.target.value)}
                placeholder="IP hoặc domain FXServer"
                required
              />
            </div>
            <div>
              <label className="fx-label" htmlFor="sh-port">
                Port
              </label>
              <input
                id="sh-port"
                className="fx-input gr-mono"
                style={{ paddingLeft: 12 }}
                value={originPort}
                onChange={(e) => setOriginPort(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="fx-label" htmlFor="sh-proto">
                Proto
              </label>
              <select
                id="sh-proto"
                className="fx-input"
                style={{ paddingLeft: 10 }}
                value={originProto}
                onChange={(e) => setOriginProto(e.target.value)}
              >
                <option value="http">http</option>
                <option value="https">https</option>
              </select>
            </div>
          </div>

          <div className="gr-alert gr-alert--static" style={{ background: "var(--fx-card-raised)" }}>
            <i className="fas fa-circle-info" aria-hidden="true" />
            <div className="gr-alert__text">
              <strong>Phí: {monthlyPrice.toLocaleString("vi-VN")}đ / tháng</strong>
              <div style={{ fontSize: 12.5, opacity: 0.85, marginTop: 2 }}>
                Chu kỳ 30 ngày. Tự động trừ từ số dư. Hết tiền → tạm ngưng, không mất dữ liệu.
              </div>
            </div>
          </div>

          <div className="gm-actions">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="fx-btn fx-btn--ghost"
            >
              Huỷ
            </button>
            <button type="submit" disabled={busy} className="fx-btn">
              <i className="fas fa-plus" aria-hidden="true" />
              {busy ? "Đang tạo..." : "Tạo server"}
            </button>
          </div>
        </form>
      </DashboardModal>

      <DashboardModal
        isOpen={guideOpen}
        onClose={() => setGuideOpen(false)}
        title="Hướng dẫn cấu hình FiveM Shield CDN"
      >
        <ol className="gr-steps">
          <li className="gr-steps__item">
            <span className="gr-steps__num">1</span>
            <div>
              <h3 className="gr-steps__title">Tạo Shield &amp; nhận URL /files + adhesive_cdnKey</h3>
              <p className="gr-steps__text">
                Bấm <strong>+ Server mới</strong>, nhập IP/Domain FXServer của bạn. Hệ thống tự cấp
                URL dạng <code className="gr-inline-code">https://grandrp-vn.vercel.app/t/code/files</code>{" "}
                (kết thúc bằng <code className="gr-inline-code">/files</code>, không có dấu{" "}
                <code className="gr-inline-code">/</code> cuối) và một khóa{" "}
                <code className="gr-inline-code">adhesive_cdnKey</code> ngẫu nhiên.
              </p>
            </div>
          </li>
          <li className="gr-steps__item">
            <span className="gr-steps__num">2</span>
            <div>
              <h3 className="gr-steps__title">Dán 2 dòng vào server.cfg</h3>
              <p className="gr-steps__text">
                Khóa <code className="gr-inline-code">adhesive_cdnKey</code> bắt buộc để FXServer mã
                hoá stream giống nhau cho mọi người chơi, giúp CDN cache hiệu quả.
              </p>
            </div>
          </li>
          <li className="gr-steps__item">
            <span className="gr-steps__num">3</span>
            <div>
              <h3 className="gr-steps__title">Khởi động lại FXServer</h3>
              <p className="gr-steps__text">
                Người chơi kết nối sẽ tải tài nguyên qua CDN tốc độ cao. Mọi request tool dump không
                hợp lệ đều bị chặn tại CDN trước khi chạm tới server gốc của bạn.
              </p>
            </div>
          </li>
        </ol>
      </DashboardModal>
    </DashboardShell>
  );
}
