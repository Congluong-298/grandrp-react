import { useEffect, useMemo, useState } from "react";
import {
  CrownIcon,
  DiamondDownload,
  DiamondGlyph,
  formatUpdated,
  formatValue,
  SectionHead,
  Sparkle,
} from "./ui";

export function useLeaderboard() {
  const [data, setData] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    let first = true;

    const load = () => {
      if (!first && document.visibilityState === "hidden") return;
      first = false;
      fetch("/api/leaderboard", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (!alive) return;
          if (json && Array.isArray(json.boards)) {
            setData(json);
          }
          setLoaded(true);
        })
        .catch(() => {
          if (alive) setLoaded(true);
        });
    };

    load();
    const timer = setInterval(load, 120000);
    document.addEventListener("visibilitychange", load);

    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, []);

  return { data, loaded };
}

const BOARD_META = {
  rich: {
    tab: "Đại gia",
    title: "Giàu nhất thành phố",
    desc: "Những cái tên nắm giữ khối tài sản lớn nhất Los Santos.",
    metric: "Tài sản",
    icon: <DiamondGlyph size={18} />,
  },
  online: {
    tab: "Cày online",
    title: "Chăm chỉ nhất thành phố",
    desc: "Những người dành nhiều thời gian nhất để sống trong thành phố.",
    metric: "Thời gian online",
    icon: (
      <svg width={18} height={18} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M12 7.5V12l3 2"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  crew: {
    tab: "Crew",
    title: "Crew quyền lực nhất",
    desc: "Những băng nhóm có thế lực và danh tiếng lớn nhất thành phố.",
    metric: "Điểm thế lực",
    icon: (
      <svg width={18} height={18} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 2.8 19.5 6v5.6c0 4.6-3.2 8.2-7.5 9.6-4.3-1.4-7.5-5-7.5-9.6V6L12 2.8Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="m8.8 12 2.2 2.2 4.2-4.4"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  race: {
    tab: "Đua top",
    title: "Tay lái huyền thoại",
    desc: "Thời gian một vòng nhanh nhất trên các đường đua của thành phố.",
    metric: "Vòng nhanh nhất",
    lowerIsBetter: true,
    icon: (
      <svg width={18} height={18} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M5 21V3.5m0 0h12.5l-2.2 4 2.2 4H5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M9 3.5v8M13 3.5v8M5 7.5h12"
          stroke="currentColor"
          strokeWidth="1.1"
          opacity=".55"
        />
      </svg>
    ),
  },
  level: {
    tab: "Cấp độ",
    title: "Cấp độ cao nhất",
    desc: "Những nhân vật dày dạn kinh nghiệm nhất thành phố.",
    metric: "Cấp độ",
    icon: (
      <svg width={18} height={18} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="m12 3 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.4l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8L12 3Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
};

const BOARD_ORDER = ["rich", "online", "crew", "race", "level"];

export function boardMeta(board) {
  return (
    BOARD_META[board.id] ?? {
      tab: board.title || board.id,
      title: board.title || board.id,
      desc: "",
      metric: "Điểm",
      icon: <DiamondGlyph size={18} />,
    }
  );
}

function RankBadge({ rank }) {
  const tier = rank === 1 ? "diamond" : rank === 2 ? "platinum" : rank === 3 ? "rose" : "onyx";
  return (
    <span className={`lx-rank lx-rank--${tier}`} aria-label={`Hạng ${rank}`}>
      <span className="lx-rank__n">{rank}</span>
    </span>
  );
}

function initialsOf(name) {
  const parts = name.trim().split(/[\s_]+/).filter(Boolean);
  const picks = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : [parts[0] ?? "?"];
  return picks
    .map((p) => Array.from(p)[0] ?? "")
    .join("")
    .toUpperCase();
}

function PodiumSlot({ row, board, place }) {
  return (
    <li className={`lx-podium__slot lx-podium__slot--${place}`}>
      <div className="lx-podium__card">
        {place === 1 && (
          <span className="lx-podium__crown" aria-hidden="true">
            <CrownIcon size={30} />
            <Sparkle className="lx-podium__twinkle lx-podium__twinkle--a" size={12} />
            <Sparkle className="lx-podium__twinkle lx-podium__twinkle--b" size={9} />
          </span>
        )}
        <span className={`lx-avatar lx-avatar--${place}`} aria-hidden="true">
          <span>{initialsOf(row.name)}</span>
        </span>
        <strong className="lx-podium__name" title={row.name}>
          {row.name}
        </strong>
        {row.sub && <span className="lx-podium__sub">{row.sub}</span>}
        <span className="lx-podium__value">{formatValue(board.unit, row.value, true)}</span>
      </div>
      <div className="lx-podium__pillar" aria-hidden="true">
        <RankBadge rank={place} />
      </div>
    </li>
  );
}

function RankList({ rows, board, meta }) {
  const values = board.rows.map((r) => r.value).filter((v) => v > 0);
  const best = meta.lowerIsBetter ? Math.min(...values) : Math.max(...values);

  return (
    <ol className="lx-ranklist" start={rows[0]?.rank}>
      {rows.map((row) => {
        const pct =
          !Number.isFinite(best) || best <= 0 || row.value <= 0
            ? 0
            : Math.max(
                6,
                Math.min(100, meta.lowerIsBetter ? (best / row.value) * 100 : (row.value / best) * 100)
              );

        return (
          <li className="lx-ranklist__row" key={row.rank}>
            <RankBadge rank={row.rank} />
            <span className="lx-ranklist__who">
              <strong title={row.name}>{row.name}</strong>
              {row.sub && <small>{row.sub}</small>}
            </span>
            <span className="lx-ranklist__val">
              <b>{formatValue(board.unit, row.value, true)}</b>
              <i className="lx-ranklist__bar" aria-hidden="true">
                <i style={{ width: `${pct}%` }} />
              </i>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export default function LeaderboardSection({ data, loaded, onDownload }) {
  const boards = useMemo(() => {
    const list = data?.boards ?? [];
    if (list.length) {
      return [
        ...BOARD_ORDER.map((id) => list.find((b) => b.id === id)).filter(Boolean),
        ...list.filter((b) => !BOARD_ORDER.includes(b.id)),
      ];
    }
    return BOARD_ORDER.map((id) => ({ id, unit: "points", rows: [] }));
  }, [data]);

  const [activeId, setActiveId] = useState(BOARD_ORDER[0]);
  const activeBoard = boards.find((b) => b.id === activeId) ?? boards[0];
  const meta = boardMeta(activeBoard);
  const top3 = activeBoard.rows.slice(0, 3);
  const rest = activeBoard.rows.slice(3, 10);
  const updatedText = formatUpdated(data?.updatedAt ?? null);

  return (
    <section id="bang-xep-hang" className="lx-section lx-hall" aria-labelledby="lx-hall-title">
      <div className="lx-hall__glow" aria-hidden="true" />
      <div className="lx-wrap">
        <SectionHead
          eyebrow="Đại sảnh danh vọng"
          title={
            <span id="lx-hall-title">
              Bảng xếp hạng <em>thành phố</em>
            </span>
          }
          desc="Đại gia, crew, tay đua và những người cày bền bỉ nhất — tên của bạn có thể nằm ở đây vào tuần sau."
        />

        <div className="lx-tabs" role="tablist" aria-label="Chọn bảng xếp hạng">
          {boards.map((board) => {
            const m = boardMeta(board);
            const selected = board.id === activeBoard.id;
            return (
              <button
                key={board.id}
                type="button"
                role="tab"
                id={`lx-tab-${board.id}`}
                aria-selected={selected}
                aria-controls="lx-hall-panel"
                className={`lx-tab${selected ? " is-active" : ""}`}
                onClick={() => setActiveId(board.id)}
              >
                <span className="lx-tab__icon">{m.icon}</span>
                {m.tab}
              </button>
            );
          })}
        </div>

        <div
          id="lx-hall-panel"
          className="lx-hall__panel"
          role="tabpanel"
          aria-labelledby={`lx-tab-${activeBoard.id}`}
        >
          <header className="lx-hall__panel-head">
            <div>
              <h3 className="lx-hall__board-title">{meta.title}</h3>
              {meta.desc && <p>{meta.desc}</p>}
            </div>
            <div className="lx-hall__meta">
              {data?.sample && (
                <span className="lx-chip lx-chip--warn">Dữ liệu mẫu · chỉ để xem trước</span>
              )}
              {updatedText && activeBoard.rows.length > 0 && (
                <span className="lx-chip">Cập nhật {updatedText}</span>
              )}
              <span className="lx-chip lx-chip--ghost">Xếp theo: {meta.metric}</span>
            </div>
          </header>

          {!loaded ? (
            <div
              className="lx-hall__skeleton"
              aria-busy="true"
              aria-label="Đang tải bảng xếp hạng"
            >
              {Array.from({ length: 6 }, (_, idx) => (
                <span key={idx} />
              ))}
            </div>
          ) : activeBoard.rows.length === 0 ? (
            <div className="lx-hall__empty">
              <span className="lx-hall__empty-gem" aria-hidden="true">
                <DiamondGlyph size={34} />
              </span>
              <h4>Ngai vàng đang chờ chủ nhân</h4>
              <p>
                Bảng {meta.tab.toLowerCase()} sẽ hiện ngay khi máy chủ đồng bộ dữ liệu. Vào thành
                phố sớm để ghi danh đầu tiên.
              </p>
              <DiamondDownload
                size="md"
                label="Tải launcher"
                sub="Miễn phí · Windows 10/11"
                onDownload={onDownload}
              />
            </div>
          ) : (
            <div className="lx-hall__grid">
              <ol className="lx-podium" aria-label="Top 3">
                {top3[1] && <PodiumSlot row={top3[1]} board={activeBoard} place={2} />}
                {top3[0] && <PodiumSlot row={top3[0]} board={activeBoard} place={1} />}
                {top3[2] && <PodiumSlot row={top3[2]} board={activeBoard} place={3} />}
              </ol>
              {rest.length > 0 ? (
                <RankList rows={rest} board={activeBoard} meta={meta} />
              ) : (
                <p className="lx-hall__few">
                  Còn {10 - top3.length} vị trí trong top 10 đang bỏ trống.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
