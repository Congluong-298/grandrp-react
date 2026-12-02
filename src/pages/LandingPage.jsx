import { useCallback, useEffect, useState } from "react";
import AuthModal from "../components/AuthModal";
import Gallery from "../components/Gallery";
import {
  DownloadToast,
  Header,
  MobileDownloadBar,
  Ticker,
} from "../components/LandingChrome";
import {
  Community,
  FinalCta,
  Hero,
  Lifestyle,
  Rewards,
  SiteFooter,
  Steps,
} from "../components/LandingSections";
import LeaderboardSection, { useLeaderboard } from "../components/Leaderboard";

const DEFAULT_ENJOY = {
  title: "Chọn xe của bạn sau khi đăng ký",
  subtitle: "ở cấp độ 3",
  image: "/landing/img/car.png",
  btnText: "chọn xe",
};

const DEFAULT_PROMO = {
  play: "CHƠI NGAY",
  use: "DÙNG MÃ KHUYẾN MÃI",
  code: "GRANDNOW",
  amount: "NHẬN $25 000",
  image: "/landing/img/promocode.png",
  btnText: "BẮT ĐẦU CHƠI",
};

const DEFAULT_SOCIAL = {
  youtube: "https://www.youtube.com/@GrandRPVN",
  discord: "https://discord.gg/grandrpvn",
  tiktok: "https://www.tiktok.com/@grandrpvn",
  facebook: "https://www.facebook.com/grandrpvn",
};

export default function LandingPage() {
  const [authMode, setAuthMode] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [enjoy, setEnjoy] = useState(DEFAULT_ENJOY);
  const [promo, setPromo] = useState(DEFAULT_PROMO);
  const [social, setSocial] = useState(DEFAULT_SOCIAL);
  const [toastOpen, setToastOpen] = useState(false);

  const { data: leaderboardData, loaded: leaderboardLoaded } = useLeaderboard();

  const openAuth = useCallback((mode) => {
    setAuthMode(mode);
    setMenuOpen(false);
  }, []);

  const closeAuth = useCallback(() => setAuthMode(null), []);
  const closeToast = useCallback(() => setToastOpen(false), []);
  const triggerDownload = useCallback(() => setToastOpen(true), []);

  useEffect(() => {
    fetch("/api/topup", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((user) => {
        if (user) {
          setIsLoggedIn(true);
          setIsAdmin(user.role === "admin");
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((res) => res.json())
      .then((settings) => {
        if (settings?.landing_enjoy) {
          try {
            setEnjoy({ ...DEFAULT_ENJOY, ...JSON.parse(settings.landing_enjoy) });
          } catch {
            // ignore malformed JSON
          }
        }
        if (settings?.landing_promo) {
          try {
            setPromo({ ...DEFAULT_PROMO, ...JSON.parse(settings.landing_promo) });
          } catch {
            // ignore malformed JSON
          }
        }
        const nextSocial = { ...DEFAULT_SOCIAL };
        if (settings?.social_facebook) nextSocial.facebook = settings.social_facebook;
        if (settings?.social_youtube) nextSocial.youtube = settings.social_youtube;
        if (settings?.social_discord) nextSocial.discord = settings.social_discord;
        if (settings?.social_tiktok) nextSocial.tiktok = settings.social_tiktok;
        setSocial(nextSocial);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const modal = new URLSearchParams(window.location.search).get("modal");
    if (modal === "login" || modal === "register") {
      setAuthMode(modal);
    }
  }, []);

  useEffect(() => {
    document.body.style.overflow = authMode || menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [authMode, menuOpen]);

  return (
    <div className="lx">
      <Ticker data={leaderboardData} promoCode={promo.code} />
      <Header
        isLoggedIn={isLoggedIn}
        isAdmin={isAdmin}
        discordUrl={social.discord}
        menuOpen={menuOpen}
        onToggleMenu={setMenuOpen}
        onOpenAuth={openAuth}
        onDownload={triggerDownload}
      />

      <main>
        <Hero
          isLoggedIn={isLoggedIn}
          onOpenAuth={openAuth}
          onDownload={triggerDownload}
          data={leaderboardData}
        />
        <LeaderboardSection
          data={leaderboardData}
          loaded={leaderboardLoaded}
          onDownload={triggerDownload}
        />
        <Steps
          isLoggedIn={isLoggedIn}
          onOpenAuth={openAuth}
          onDownload={triggerDownload}
        />
        <Lifestyle />
        <Gallery />
        <Rewards promo={promo} enjoy={enjoy} onOpenAuth={openAuth} />
        <Community social={social} />
        <FinalCta onDownload={triggerDownload} />
      </main>

      <SiteFooter isAdmin={isAdmin} discordUrl={social.discord} />
      <MobileDownloadBar onDownload={triggerDownload} hidden={authMode !== null || menuOpen} />
      <DownloadToast
        open={toastOpen}
        onClose={closeToast}
        isLoggedIn={isLoggedIn}
        onOpenAuth={openAuth}
      />
      <AuthModal mode={authMode} onClose={closeAuth} onSwitchMode={setAuthMode} />
    </div>
  );
}
