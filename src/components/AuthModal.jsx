import { useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertIcon, PasswordField, StrengthMeter, TextField } from "./FormFields";
import {
  ArrowIcon,
  CheckIcon,
  CloseIcon,
  Crest,
  DiamondDownload,
  GemButton,
  SERVERS,
} from "./ui";

const DEFAULT_SERVER = SERVERS[0].code;

export default function AuthModal({ mode, onClose, onSwitchMode }) {
  const navigate = useNavigate();
  const titleId = useId();
  const [regDone, setRegDone] = useState(false);
  const [username, setUsername] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regRepeat, setRegRepeat] = useState("");
  const [policy, setPolicy] = useState(false);
  const [loginId, setLoginId] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotDone, setForgotDone] = useState(false);
  const [forgotId, setForgotId] = useState("");
  const [error, setError] = useState("");
  const [errorKey, setErrorKey] = useState(0);
  const [regMessage, setRegMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  const showError = (msg) => {
    setError(msg);
    setErrorKey((k) => k + 1);
  };

  const isOpen = mode !== null;

  useEffect(() => {
    if (mode !== null) {
      setError("");
      setRegMessage("");
      setForgotMode(false);
      setForgotDone(false);
      if (mode === "register") setRegDone(false);
    }
  }, [mode]);

  useEffect(() => {
    if (!isOpen) return;
    const prevFocus = document.activeElement;

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      const panel = panelRef.current;
      if (e.key !== "Tab" || !panel) return;
      const focusables = Array.from(
        panel.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null);

      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (e.shiftKey && (active === first || !panel.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !panel.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (prevFocus && typeof prevFocus.focus === "function" && document.contains(prevFocus)) {
        prevFocus.focus({ preventScroll: true });
      }
    };
  }, [isOpen]);

  useEffect(() => {
    if (mode === null) return;
    const t = setTimeout(() => {
      const target = panelRef.current?.querySelector(
        "input:not([type=radio]):not([type=checkbox]), button.lx-auth__primary"
      );
      target?.focus({ preventScroll: true });
    }, 30);
    return () => clearTimeout(t);
  }, [mode, regDone, forgotMode, forgotDone]);

  if (mode === null) return null;

  const isLogin = mode === "login";
  const isRegister = mode === "register";

  const handleRegister = async () => {
    if (!username.trim()) return showError("Vui lòng nhập tên đăng nhập");
    if (!/^[a-z0-9_]{3,30}$/i.test(username.trim())) {
      return showError("Tên đăng nhập 3-30 ký tự, chỉ chữ/số/dấu gạch dưới");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      return showError("Vui lòng nhập email hợp lệ");
    }
    if (regPassword.length < 6) {
      return showError("Mật khẩu phải có ít nhất 6 ký tự");
    }
    if (regPassword !== regRepeat) {
      return showError("Mật khẩu xác nhận không khớp");
    }
    if (!policy) {
      return showError("Bạn chưa đồng ý chính sách");
    }

    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          email: regEmail.trim(),
          password: regPassword,
          server: DEFAULT_SERVER,
        }),
      });
      const json = await res.json();
      if (!res.ok) return showError(json.error || "Đăng ký thất bại");
      setRegDone(true);
      setRegMessage(json.message || "Đăng ký thành công! Vui lòng kiểm tra email để kích hoạt.");
    } catch {
      showError("Đã xảy ra lỗi. Vui lòng thử lại");
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginId.trim(),
          password: loginPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        return showError(
          json.error === "Invalid credentials"
            ? "Sai email/tên đăng nhập hoặc mật khẩu"
            : json.error || "Đăng nhập thất bại"
        );
      }
      onClose();
      navigate("/dashboard/client");
    } catch {
      showError("Đã xảy ra lỗi. Vui lòng thử lại");
    } finally {
      setBusy(false);
    }
  };

  const resetForgot = () => {
    setError("");
    setForgotMode(false);
    setForgotDone(false);
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    if (busy) return;
    const val = forgotId.trim();
    if (!val) return showError("Vui lòng nhập email hoặc tên đăng nhập");
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/launcher/auth/forgetpassword", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: val }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return showError(json?.message || "Chưa gửi được yêu cầu. Vui lòng thử lại");
      }
      setForgotDone(true);
    } catch {
      showError("Đã xảy ra lỗi. Vui lòng thử lại");
    } finally {
      setBusy(false);
    }
  };

  const errorBanner = error ? (
    <div className="lx-auth__error" role="alert" key={errorKey}>
      <AlertIcon />
      <span>{error}</span>
    </div>
  ) : null;

  const switchPrompt = (
    <p className="lx-auth__switch">
      {isLogin ? (
        <>
          Chưa có tài khoản?{" "}
          <button type="button" onClick={() => onSwitchMode("register")}>
            Đăng ký miễn phí
          </button>
        </>
      ) : (
        <>
          Đã có tài khoản?{" "}
          <button type="button" onClick={() => onSwitchMode("login")}>
            Đăng nhập
          </button>
        </>
      )}
    </p>
  );

  const repeatMismatch = regRepeat.length > 0 && regPassword !== regRepeat;

  return (
    <div
      className="lx-auth"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="lx-auth__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="lx-auth__top">
          <Crest size="sm" />
          <button
            type="button"
            className="lx-iconbtn lx-auth__close"
            onClick={onClose}
            aria-label="Đóng"
          >
            <CloseIcon />
          </button>
        </div>

        {isLogin && !forgotMode && (
          <form className="lx-auth__body" onSubmit={handleLogin}>
            <p className="lx-auth__kicker">Tài khoản game</p>
            <h3 className="lx-auth__title" id={titleId}>
              Đăng nhập
            </h3>
            <p className="lx-auth__hint">
              Dùng email hoặc tên đăng nhập cùng mật khẩu đã đăng ký để vào trung tâm tài khoản.
            </p>
            {errorBanner}
            <TextField
              id="login-email"
              label="Email hoặc tên đăng nhập"
              icon="user"
              autoComplete="username"
              placeholder="Email hoặc tên đăng nhập"
              value={loginId}
              onChange={setLoginId}
              required
            />
            <PasswordField
              id="login-password"
              label="Mật khẩu"
              autoComplete="current-password"
              placeholder="Nhập mật khẩu"
              value={loginPassword}
              onChange={setLoginPassword}
              required
            />
            <button
              type="button"
              className="lx-auth__forgot"
              onClick={() => {
                setError("");
                setForgotId((prev) => prev || loginId.trim());
                setForgotDone(false);
                setForgotMode(true);
              }}
            >
              Quên mật khẩu?
            </button>
            <GemButton
              variant="solid"
              size="lg"
              className="lx-auth__primary"
              type="submit"
              busy={busy}
            >
              {busy ? "Đang đăng nhập" : "Đăng nhập"}
              {!busy && <ArrowIcon size={16} />}
            </GemButton>
            {switchPrompt}
          </form>
        )}

        {isLogin && forgotMode && !forgotDone && (
          <form className="lx-auth__body" onSubmit={handleForgot}>
            <p className="lx-auth__kicker">Tài khoản game</p>
            <h3 className="lx-auth__title" id={titleId}>
              Quên mật khẩu
            </h3>
            <p className="lx-auth__hint">
              Nhập email hoặc tên đăng nhập. Liên kết đặt lại mật khẩu sẽ được gửi tới email bạn đã
              dùng để đăng ký.
            </p>
            {errorBanner}
            <TextField
              id="forgot-id"
              label="Email hoặc tên đăng nhập"
              icon="user"
              autoComplete="username"
              placeholder="Email hoặc tên đăng nhập"
              value={forgotId}
              onChange={setForgotId}
              required
            />
            <GemButton
              variant="solid"
              size="lg"
              className="lx-auth__primary"
              type="submit"
              busy={busy}
            >
              {busy ? "Đang gửi" : "Gửi liên kết đặt lại"}
              {!busy && <ArrowIcon size={16} />}
            </GemButton>
            <p className="lx-auth__switch">
              Nhớ ra mật khẩu rồi?{" "}
              <button type="button" onClick={resetForgot}>
                Quay lại đăng nhập
              </button>
            </p>
          </form>
        )}

        {isLogin && forgotMode && forgotDone && (
          <div className="lx-auth__body">
            <div className="lx-auth__done">
              <span className="lx-auth__done-icon">
                <CheckIcon size={30} />
              </span>
              <p className="lx-auth__kicker">Đã nhận yêu cầu</p>
              <h3 className="lx-auth__title" id={titleId}>
                Kiểm tra hộp thư của bạn
              </h3>
              <p className="lx-auth__hint">
                Nếu tài khoản tồn tại, liên kết đặt lại mật khẩu đã được gửi tới email đã đăng ký.
                Liên kết có hiệu lực trong 1 giờ — chưa thấy thư thì xem cả mục Thư rác.
              </p>
              <div className="lx-auth__choice lx-auth__choice--stack">
                <GemButton size="lg" className="lx-auth__primary" onClick={resetForgot}>
                  Quay lại đăng nhập
                </GemButton>
              </div>
            </div>
          </div>
        )}

        {isRegister && (
          <form className="lx-auth__body" onSubmit={(e) => e.preventDefault()}>
            {!regDone ? (
              <>
                <p className="lx-auth__kicker">Đăng ký tài khoản game</p>
                <h3 className="lx-auth__title" id={titleId}>
                  Tạo tài khoản
                </h3>
                {errorBanner}
                <TextField
                  id="reg-username"
                  label="Tên đăng nhập"
                  icon="user"
                  autoComplete="username"
                  placeholder="tendangnhap"
                  value={username}
                  onChange={setUsername}
                  note={
                    <p className="lx-field__note">3–30 ký tự: chữ, số hoặc dấu gạch dưới.</p>
                  }
                />
                <TextField
                  id="reg-email"
                  label="Email"
                  type="email"
                  icon="mail"
                  autoComplete="email"
                  placeholder="example@email.com"
                  value={regEmail}
                  onChange={setRegEmail}
                />
                <div className="lx-field-row">
                  <PasswordField
                    id="reg-password"
                    label="Mật khẩu"
                    autoComplete="new-password"
                    placeholder="Tối thiểu 6 ký tự"
                    value={regPassword}
                    onChange={setRegPassword}
                    note={<StrengthMeter password={regPassword} />}
                  />
                  <PasswordField
                    id="reg-repeat"
                    label="Nhập lại mật khẩu"
                    autoComplete="new-password"
                    placeholder="Nhập lại mật khẩu"
                    value={regRepeat}
                    onChange={setRegRepeat}
                    invalid={repeatMismatch}
                    note={
                      regRepeat.length > 0 ? (
                        <p
                          className={`lx-field__note${
                            repeatMismatch ? " lx-field__note--bad" : " lx-field__note--ok"
                          }`}
                        >
                          {repeatMismatch ? "Chưa khớp với mật khẩu" : "Đã khớp"}
                        </p>
                      ) : null
                    }
                  />
                </div>
                <label className="lx-check">
                  <input
                    type="checkbox"
                    id="reg-policy"
                    checked={policy}
                    onChange={(e) => setPolicy(e.target.checked)}
                  />
                  <span className="lx-check__box" aria-hidden="true">
                    <CheckIcon size={13} />
                  </span>
                  <span>Tôi đồng ý với điều khoản sử dụng và chính sách bảo mật</span>
                </label>
                <GemButton
                  variant="solid"
                  size="lg"
                  className="lx-auth__primary"
                  onClick={handleRegister}
                  busy={busy}
                >
                  {busy ? "Đang tạo tài khoản" : "Đăng ký"}
                  {!busy && <ArrowIcon size={16} />}
                </GemButton>
                {switchPrompt}
              </>
            ) : (
              <div className="lx-auth__done">
                <span className="lx-auth__done-icon">
                  <CheckIcon size={30} />
                </span>
                <p className="lx-auth__kicker">Bạn đã đăng ký thành công</p>
                <h3 className="lx-auth__title" id={titleId}>
                  Vui lòng kiểm tra email để kích hoạt
                </h3>
                {regMessage && <p className="lx-auth__hint">{regMessage}</p>}
                <div className="lx-auth__choice lx-auth__choice--stack">
                  <DiamondDownload size="md" sub={SERVERS[0] ? "Windows 10/11 · 12 MB" : undefined} />
                  <GemButton size="lg" onClick={() => onSwitchMode("login")}>
                    Đăng nhập ngay
                  </GemButton>
                </div>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
