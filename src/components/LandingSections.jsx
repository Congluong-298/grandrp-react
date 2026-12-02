import { Link } from "react-router-dom";
import { boardMeta } from "./Leaderboard";
import {
  ArrowIcon,
  Brand,
  CheckIcon,
  CopyIcon,
  CrownIcon,
  DiamondDownload,
  DiamondGlyph,
  DiscordIcon,
  FacebookIcon,
  formatValue,
  GemButton,
  GUIDE_URL,
  LAUNCHER_META,
  LOGO_WORDMARK,
  PlayIcon,
  SectionHead,
  SERVERS,
  Sparkle,
  TiktokIcon,
  useCopy,
  WindowsIcon,
  YoutubeIcon,
} from "./ui";

const FACTS = [
  { value: "300+", label: "mẫu xe" },
  { value: "15+", label: "sự kiện" },
  { value: "5", label: "băng đảng" },
];

const HERO_BOARDS = ["rich", "race", "crew", "online", "level"];

export function Hero({ isLoggedIn, onOpenAuth, onDownload, data }) {
  const legends = HERO_BOARDS.map((id) =>
    data?.boards?.find((b) => b.id === id && b.rows?.length)
  )
    .filter(Boolean)
    .slice(0, 3);

  return (
    <section className="lx-hero" aria-labelledby="lx-hero-title">
      <picture className="lx-hero__bg">
        <source media="(max-width: 760px)" srcSet="/landing/v2/hero-mobile.webp" />
        <source media="(max-width: 1024px)" srcSet="/landing/v2/cta-skyline.webp" />
        <img src="/landing/v2/hero-desktop.webp" alt="" fetchPriority="high" />
      </picture>
      <div className="lx-hero__veil" aria-hidden="true" />
      <div className="lx-hero__rays" aria-hidden="true" />
      <div className="lx-hero__dust" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => (
          <Sparkle
            key={i}
            className={`lx-dust lx-dust--${i + 1}`}
            size={6 + ((5 * i) % 9)}
          />
        ))}
      </div>

      <div className="lx-wrap lx-hero__inner">
        <img
          className="lx-hero__logo"
          src={LOGO_WORDMARK}
          alt="GRAND ROLEPLAY"
          width={640}
          height={173}
          fetchPriority="high"
        />
        <span className="lx-hero__kicker">
          <i aria-hidden="true" />
          Máy chủ nhập vai GTA V · Việt Nam
          <i aria-hidden="true" />
        </span>
        <h1 id="lx-hero-title" className="lx-hero__title">
          Sống xa hoa.<em>Thành huyền thoại.</em>
        </h1>
        <p className="lx-hero__lead">
          Siêu xe, biệt thự, crew của riêng bạn — và một chỗ đứng trên bảng vàng của cả thành phố.
          Câu chuyện bắt đầu từ một cú bấm.
        </p>

        <div className="lx-hero__cta">
          <DiamondDownload
            size="xl"
            anchor
            label="Tải launcher"
            sub={
              <>
                <WindowsIcon size={12} /> Miễn phí · {LAUNCHER_META}
              </>
            }
            onDownload={onDownload}
          />
          <div className="lx-hero__sub-cta">
            {isLoggedIn ? (
              <GemButton size="lg" href="/dashboard/client">
                Trang cá nhân <ArrowIcon size={16} />
              </GemButton>
            ) : (
              <GemButton size="lg" onClick={() => onOpenAuth("register")}>
                Tạo tài khoản <ArrowIcon size={16} />
              </GemButton>
            )}
            <GemButton size="lg" href="#bang-xep-hang">
              <CrownIcon size={15} /> Bảng xếp hạng
            </GemButton>
          </div>
        </div>

        <ul className="lx-hero__trust">
          <li>
            <CheckIcon size={14} /> Miễn phí
          </li>
          <li>
            <CheckIcon size={14} /> Tự động cập nhật
          </li>
          <li>
            <CheckIcon size={14} /> Cần GTA V bản quyền
          </li>
        </ul>
      </div>

      <div className="lx-wrap lx-hero__foot">
        {legends.length > 0 ? (
          <div className="lx-legends">
            <span className="lx-legends__label">
              <CrownIcon size={14} /> Huyền thoại hiện tại
            </span>
            <ul>
              {legends.map((board) => (
                <li key={board.id}>
                  <a href="#bang-xep-hang">
                    <span className="lx-legends__board">{boardMeta(board).tab}</span>
                    <strong title={board.rows[0].name}>{board.rows[0].name}</strong>
                    <em>{formatValue(board.unit, board.rows[0].value, true)}</em>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <dl className="lx-legends lx-legends--facts">
            {FACTS.map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}

export function Steps({ isLoggedIn, onOpenAuth, onDownload }) {
  const { copied, copy } = useCopy();

  return (
    <section id="bat-dau" className="lx-section lx-steps">
      <div className="lx-wrap">
        <SectionHead
          eyebrow="Nghi thức nhập thành"
          title={
            <>
              Ba bước để <em>bước vào</em> thành phố
            </>
          }
          desc="Không cấu hình rườm rà. Tải launcher, tạo tài khoản, chọn máy chủ — vài phút sau bạn đã đứng giữa Los Santos."
        />

        <ol className="lx-timeline">
          <li className="lx-tl lx-tl--key">
            <span className="lx-tl__node" aria-hidden="true">
              <b>I</b>
            </span>
            <div className="lx-tl__card">
              <h3>Tải launcher</h3>
              <p>
                Một tệp nhỏ cho Windows 10/11. Launcher tự tải bản cập nhật mới nhất mỗi lần bạn mở.
              </p>
              <DiamondDownload
                size="md"
                label="Tải ngay"
                sub={LAUNCHER_META}
                onDownload={onDownload}
              />
            </div>
          </li>

          <li className="lx-tl">
            <span className="lx-tl__node" aria-hidden="true">
              <b>II</b>
            </span>
            <div className="lx-tl__card">
              <h3>Tạo tài khoản</h3>
              <p>
                Đăng ký miễn phí bằng email và kích hoạt qua thư xác nhận. Bạn cần sở hữu GTA V bản
                quyền trên PC.
              </p>
              {isLoggedIn ? (
                <GemButton href="/dashboard/client">
                  Bạn đã đăng nhập <ArrowIcon size={16} />
                </GemButton>
              ) : (
                <GemButton onClick={() => onOpenAuth("register")}>
                  Đăng ký tài khoản <ArrowIcon size={16} />
                </GemButton>
              )}
            </div>
          </li>

          <li className="lx-tl">
            <span className="lx-tl__node" aria-hidden="true">
              <b>III</b>
            </span>
            <div className="lx-tl__card">
              <h3>Chọn máy chủ &amp; vào game</h3>
              <p>Mở launcher, chọn máy chủ bạn muốn và bắt đầu câu chuyện của mình.</p>
              <div className="lx-servers">
                {SERVERS.map((srv) => (
                  <button
                    key={srv.code}
                    type="button"
                    className="lx-server"
                    onClick={() => copy(srv.ip)}
                    title={`Bấm để sao chép ${srv.ip}`}
                  >
                    <span className="lx-server__dot" aria-hidden="true" />
                    <span className="lx-server__name">
                      {srv.label}
                      <small>{copied === srv.ip ? "Đã sao chép địa chỉ" : srv.ip}</small>
                    </span>
                    {copied === srv.ip ? <CheckIcon /> : <CopyIcon />}
                  </button>
                ))}
              </div>
            </div>
          </li>
        </ol>

        <a className="lx-guide" href={GUIDE_URL} target="_blank" rel="noreferrer">
          <span className="lx-guide__play">
            <PlayIcon />
          </span>
          Xem video hướng dẫn trên YouTube
          <ArrowIcon size={16} />
        </a>
      </div>
    </section>
  );
}

const FEATURES = [
  {
    img: "/landing/v2/feat-cars.webp",
    tag: "300+ mẫu xe",
    title: "Garage triệu đô",
    text: "Drift đêm hay đua drag — chọn chiếc xe hợp gu và làm chủ mọi cung đường.",
  },
  {
    img: "/landing/v2/feat-events.webp",
    tag: "15+ sự kiện",
    title: "Sự kiện không ngơi nghỉ",
    text: "Hơn 15 sự kiện cùng phần thưởng hấp dẫn — luôn có lý do để vượt lên trước.",
  },
  {
    img: "/landing/v2/feat-gangs.webp",
    tag: "5 băng đảng",
    title: "Crew & thế lực",
    text: "Gia nhập một trong 5 băng đảng, thực hiện phi vụ lớn hoặc tự gây dựng thế lực riêng.",
  },
  {
    img: "/landing/v2/feat-business.webp",
    tag: "Kinh doanh",
    title: "Từ tay trắng đến đại gia",
    text: "Quản lý hàng hoá, tự định giá, xây doanh nghiệp — leo lên bảng đại gia bằng chính đôi tay.",
  },
];

export function Lifestyle() {
  return (
    <section id="phong-cach" className="lx-section lx-life">
      <div className="lx-wrap">
        <SectionHead
          eyebrow="Phong cách sống"
          title={
            <>
              Một thành phố, <em>vô vàn</em> lối sống
            </>
          }
          desc="Mỗi người chơi là một nhân vật thật trong thành phố — bạn chọn trở thành ai."
        />
        <div className="lx-life__grid">
          {FEATURES.map((feat, idx) => (
            <article className="lx-life__card" key={feat.img}>
              <img src={feat.img} alt="" loading="lazy" decoding="async" />
              <span className="lx-life__index" aria-hidden="true">
                0{idx + 1}
              </span>
              <div className="lx-life__body">
                <span className="lx-life__tag">
                  <DiamondGlyph size={13} /> {feat.tag}
                </span>
                <h3>{feat.title}</h3>
                <p>{feat.text}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Rewards({ promo, enjoy, onOpenAuth }) {
  const { copied, copy } = useCopy();

  return (
    <section id="qua-tang" className="lx-section lx-rewards">
      <div className="lx-wrap">
        <SectionHead
          eyebrow="Đặc quyền tân thủ"
          title={
            <>
              Vào game là có <em>quà</em>
            </>
          }
        />

        <div className="lx-rewards__grid">
          <article className="lx-voucher">
            <div className="lx-voucher__main">
              <span className="lx-voucher__kicker">
                <Sparkle size={10} /> {promo.play} <Sparkle size={10} />
              </span>
              <p className="lx-voucher__label">{promo.use}</p>
              <button
                type="button"
                className="lx-voucher__code"
                onClick={() => copy(promo.code)}
                aria-label={`Sao chép mã ${promo.code}`}
              >
                <span>{promo.code}</span>
                <em>
                  {copied === promo.code ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                  {copied === promo.code ? "Đã chép" : "Sao chép"}
                </em>
              </button>
              <h3 className="lx-voucher__amount">{promo.amount}</h3>
              <GemButton onClick={() => onOpenAuth("register")}>
                {promo.btnText} <ArrowIcon size={16} />
              </GemButton>
            </div>
            <div className="lx-voucher__stub" aria-hidden="true">
              <span>VIP</span>
              <i />
              <small>GRANDRP · Tân thủ</small>
            </div>
          </article>

          <article className="lx-gift">
            <div className="lx-gift__copy">
              <span className="lx-gift__kicker">Xe tân thủ</span>
              <h3>{enjoy.title}</h3>
              <p>{enjoy.subtitle}</p>
              <GemButton onClick={() => onOpenAuth("register")}>
                {enjoy.btnText} <ArrowIcon size={16} />
              </GemButton>
            </div>
            {enjoy.image && (
              <img className="lx-gift__img" src={enjoy.image} alt="" loading="lazy" />
            )}
          </article>
        </div>
      </div>
    </section>
  );
}

export function Community({ social }) {
  const items = [
    {
      key: "discord",
      href: social.discord,
      icon: <DiscordIcon size={24} />,
      name: "Discord",
      count: "200 000+",
      unit: "thành viên",
      text: "Trò chuyện với người chơi và đội ngũ quản trị, nhận tin tức và hỗ trợ nhanh nhất.",
      cta: "Tham gia Discord",
    },
    {
      key: "youtube",
      href: social.youtube,
      icon: <YoutubeIcon size={24} />,
      name: "YouTube",
      count: "20 000+",
      unit: "người theo dõi",
      text: "Hướng dẫn, review bản cập nhật, video xe hiếm và các buổi stream mỗi tuần.",
      cta: "Xem kênh",
    },
    {
      key: "tiktok",
      href: social.tiktok,
      icon: <TiktokIcon size={22} />,
      name: "TikTok",
      count: "11 000+",
      unit: "người theo dõi",
      text: "Những khoảnh khắc hài hước và đáng nhớ nhất trong thành phố.",
      cta: "Theo dõi",
    },
    {
      key: "facebook",
      href: social.facebook,
      icon: <FacebookIcon size={22} />,
      name: "Facebook",
      count: "4 000+",
      unit: "người theo dõi",
      text: "Thông báo chính thức và tin tức sự kiện của thành phố.",
      cta: "Theo dõi",
    },
  ].filter((item) => item.href);

  return (
    <section id="cong-dong" className="lx-section lx-community">
      <div className="lx-wrap">
        <SectionHead
          eyebrow="Cộng đồng"
          title={
            <>
              Không bao giờ <em>chơi một mình</em>
            </>
          }
          desc="Theo dõi GRANDRP để không bỏ lỡ sự kiện, bản cập nhật và quà tặng."
        />

        <div className="lx-community__grid">
          {items.map((item) => (
            <a
              key={item.key}
              className={`lx-social lx-social--${item.key}`}
              href={item.href}
              target="_blank"
              rel="noreferrer"
            >
              <span className="lx-social__icon">{item.icon}</span>
              <span className="lx-social__name">{item.name}</span>
              <span className="lx-social__count">
                {item.count} <small>{item.unit}</small>
              </span>
              <span className="lx-social__text">{item.text}</span>
              <span className="lx-social__cta">
                {item.cta} <ArrowIcon size={15} />
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FinalCta({ onDownload }) {
  return (
    <section className="lx-final" aria-labelledby="lx-final-title">
      <img
        className="lx-final__bg"
        src="/landing/v2/hero-desktop.webp"
        alt=""
        loading="lazy"
        decoding="async"
      />
      <div className="lx-final__veil" aria-hidden="true" />
      <div className="lx-wrap lx-final__inner">
        <Brand size="xl" />
        <h2 id="lx-final-title" className="lx-final__title">
          Ngai vàng <em>đang chờ</em> bạn
        </h2>
        <p className="lx-lead">
          Tải launcher, tạo tài khoản và viết tên mình lên bảng vàng của thành phố ngay hôm nay.
        </p>
        <DiamondDownload
          size="xl"
          anchor
          label="Tải launcher miễn phí"
          sub={
            <>
              <WindowsIcon size={12} /> {LAUNCHER_META}
            </>
          }
          onDownload={onDownload}
        />
      </div>
    </section>
  );
}

export function SiteFooter({ isAdmin, discordUrl }) {
  return (
    <footer className="lx-footer">
      <div className="lx-wrap">
        <div className="lx-footer__values">
          <div>
            <DiamondGlyph size={18} />
            <strong>Hỗ trợ người mới</strong>
            <p>
              Chúng tôi hướng dẫn để bạn hiểu nhập vai hoạt động thế nào. Không ai bị bỏ lại phía
              sau.
            </p>
          </div>
          <div>
            <DiamondGlyph size={18} />
            <strong>Nhập vai chất lượng cao</strong>
            <p>Đội ngũ quản trị luôn theo dõi sát để đảm bảo chuẩn nhập vai.</p>
          </div>
          <div>
            <DiamondGlyph size={18} />
            <strong>Chơi theo cách của bạn</strong>
            <p>Nhiều tổ chức để tham gia: từ y tế đến truyền thông.</p>
          </div>
        </div>

        <div className="lx-footer__main">
          <div className="lx-footer__brand">
            <Brand />
            <p>Grand Roleplay Việt Nam</p>
          </div>

          <div className="lx-footer__col">
            <h4>Liên hệ</h4>
            <p>Nếu bạn có câu hỏi</p>
            <a href="mailto:support@grandrp-vn.vercel.app">support@grandrp-vn.vercel.app</a>
            <p>Hợp tác truyền thông</p>
            <a href="mailto:partner@grandrp-vn.vercel.app">partner@grandrp-vn.vercel.app</a>
          </div>

          <div className="lx-footer__col">
            <h4>Liên kết</h4>
            <a href="#bang-xep-hang">Bảng xếp hạng</a>
            <a href={discordUrl || "https://discord.gg/grandrpvn"} target="_blank" rel="noreferrer">
              Discord hỗ trợ
            </a>
            <Link to="/dashboard/client">Trang cá nhân</Link>
            {isAdmin && <Link to="/dashboard/client">Quản trị</Link>}
          </div>
        </div>

        <p className="lx-footer__legal">
          GRANDRP không liên kết hay được xác nhận bởi Take-Two, Rockstar North Interactive hoặc bất
          kỳ chủ sở hữu bản quyền nào khác. Mọi nhãn hiệu được sử dụng thuộc về chủ sở hữu tương
          ứng.
        </p>
      </div>
    </footer>
  );
}
