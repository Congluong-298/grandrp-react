import { useState } from "react";

export function MailIcon({ size = 18 }) {
  return (
    <svg
      className="lx-field__ico"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

export function LockIcon({ size = 18 }) {
  return (
    <svg
      className="lx-field__ico"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export function UserIcon({ size = 18 }) {
  return (
    <svg
      className="lx-field__ico"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
    </svg>
  );
}

export function EyeIcon({ off }) {
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
      {off && <path d="M4 4l16 16" />}
    </svg>
  );
}

export function AlertIcon() {
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9.5" />
      <path d="M12 7.5v5.5" />
      <path d="M12 16.5h.01" />
    </svg>
  );
}

export function TextField({
  id,
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  required,
  note,
  invalid,
  disabled,
  type = "text",
  icon,
}) {
  return (
    <div className={`lx-field${invalid ? " is-invalid" : ""}`}>
      <label className="lx-field__label" htmlFor={id}>
        {label}
      </label>
      <div className="lx-field__box">
        {icon === "mail" ? <MailIcon /> : <UserIcon />}
        <input
          id={id}
          type={type}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          spellCheck={false}
          autoCapitalize="off"
        />
      </div>
      {note}
    </div>
  );
}

export function PasswordField({
  id,
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  required,
  note,
  invalid,
  disabled,
}) {
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const capsId = `${id}-caps`;

  const checkCaps = (e) => {
    if (typeof e.getModifierState === "function") {
      setCaps(e.getModifierState("CapsLock"));
    }
  };

  return (
    <div className={`lx-field lx-field--pw${invalid ? " is-invalid" : ""}`}>
      <label className="lx-field__label" htmlFor={id}>
        {label}
      </label>
      <div className="lx-field__box">
        <LockIcon />
        <input
          id={id}
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={checkCaps}
          onKeyUp={checkCaps}
          onBlur={() => setCaps(false)}
          required={required}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-describedby={caps ? capsId : undefined}
        />
        <button
          type="button"
          className="lx-field__eye"
          onClick={() => setShow((prev) => !prev)}
          aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          aria-pressed={show}
          aria-controls={id}
        >
          <EyeIcon off={show} />
        </button>
      </div>
      {caps && (
        <p className="lx-field__note lx-field__note--warn" id={capsId}>
          Caps Lock đang bật
        </p>
      )}
      {note}
    </div>
  );
}

export function strengthOf(pw) {
  if (pw.length < 6) {
    return { level: 0, label: "Quá ngắn" };
  }
  let score = 1;
  if (pw.length >= 10) score++;
  if (/[a-z]/i.test(pw) && /\d/.test(pw)) score++;
  if (/[^a-z0-9]/i.test(pw) || (/[a-z]/.test(pw) && /[A-Z]/.test(pw))) score++;
  const level = Math.min(score, 4);
  return {
    level,
    label: ["", "Yếu", "Trung bình", "Khá", "Mạnh"][level],
  };
}

export function StrengthMeter({ password }) {
  if (!password) return null;
  const { level, label } = strengthOf(password);
  return (
    <div className="lx-meter" data-level={level} aria-live="polite">
      <span className="lx-meter__bars" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      <span className="lx-meter__label">Độ mạnh: {label}</span>
    </div>
  );
}
