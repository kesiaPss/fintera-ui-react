import ProtoTypes from "prop-types";
import { Suspense, useCallback, useContext, useEffect, useState } from "react";
import { Sidebar } from "../sidebar";
import { Overlay, OnboardingTour } from "../overlays";
import { HeaderOne } from "../header";
import { ShortcutsDialog } from "../ui";
import BottomNav from "./BottomNav";
import { useKeyboardShortcuts } from "./useKeyboardShortcuts";

import { Outlet, useLocation, useNavigate } from "react-router-dom";
import AuthContext from "../../contexts/AuthContext";
import { useLocale } from "../../contexts/LocaleContext";
import { useToast } from "../../contexts/ToastContext";

import { ThemeContext } from "../../contexts/ThemeContext";

function Layout({ bg, overlay, children }) {
  const navigate = useNavigate();
  const location = useLocation();
  // Frame 06 keeps the admin's impersonation banner visible on every shell
  // page; both the restore action and its auto-restore notice surface here.
  const { user, logout, impersonating, stopImpersonating } =
    useContext(AuthContext);
  const { t } = useLocale();
  const { showToast } = useToast();
  // Settings keeps its own nested AnimatePresence, so it only fades once per
  // section instead of remounting on every settings tab.
  const pageKey = location.pathname.startsWith("/settings")
    ? "/settings"
    : location.pathname;
  const [sidebar, setSidebar] = useState(
    typeof window !== "undefined" && window.innerWidth > 1024
  );
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const openShortcuts = useCallback(() => setShortcutsOpen(true), []);
  const closeShortcuts = useCallback(() => setShortcutsOpen(false), []);
  const { shortcuts } = useKeyboardShortcuts({
    user,
    navigate,
    onOpenHelp: openShortcuts,
    enabled: Boolean(user) && !shortcutsOpen,
  });
  const [theme, setTheme] = useState(() => {
    const storedTheme = localStorage.getItem("theme");
    return storedTheme === "" || storedTheme ? storedTheme : "";
  });

  const handleLogout = async () => {
    await logout();
    navigate("/signin");
  };

  const handleStopImpersonating = async () => {
    const result = await stopImpersonating();
    if (result?.success) {
      showToast(t("impersonation.returned"), "success");
      navigate("/users");
    }
  };

  useEffect(() => {
    const handleAutoRestored = () =>
      showToast(t("impersonation.expired"), "info");
    window.addEventListener("impersonation:auto-restored", handleAutoRestored);
    return () =>
      window.removeEventListener("impersonation:auto-restored", handleAutoRestored);
  }, [showToast, t]);

  // On phones the sidebar is an off-canvas drawer; any navigation should
  // dismiss it. On desktop it stays docked and open.
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setSidebar(false);
    }
  }, [location.pathname]);

  useEffect(() => {
    if (typeof window === "undefined" || window.innerWidth >= 1024 || !sidebar) {
      return undefined;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setSidebar(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [sidebar]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      <div className={`layout-wrapper ${sidebar ? "active" : ""} w-full bg-canvas`}>
        <div className="relative flex w-full">
          {user ? (
            <Sidebar
              handleActive={() => setSidebar(!sidebar)}
              user={user}
              handleLogout={handleLogout}
              open={sidebar}
            />
          ) : (
            <div>Sidebar render ...</div>
          )}
          {/* Only show overlay on mobile when sidebar is active */}
          {overlay ? overlay : sidebar && <Overlay handleClick={() => setSidebar(false)} />}
          <div
            className={`body-wrapper min-h-screen flex-1 overflow-x-hidden bg-canvas pb-[72px] md:pb-0 ${
              bg || ""
            }`}
          >
            {user && impersonating && (
              <div
                role="status"
                className="sticky top-0 z-[80] flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-b border-warning/40 bg-warning-soft px-4 py-2"
              >
                <p className="text-label font-semibold text-warning">
                  {t("impersonation.banner", {
                    name: user.full_name || user.email || "",
                  })}
                </p>
                <button
                  type="button"
                  onClick={handleStopImpersonating}
                  className="text-label font-bold text-brand hover:underline"
                >
                  {t("impersonation.return")}
                </button>
              </div>
            )}
            <HeaderOne
              handleSidebar={() => setSidebar(!sidebar)}
              sidebarOpen={sidebar}
              onOpenShortcuts={openShortcuts}
            />
            <Suspense
              fallback={
                <div className="flex h-[calc(100vh-64px)] w-full items-center justify-center">
                  <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand border-t-transparent" />
                </div>
              }
            >
              <div key={pageKey} className="motion-page">
                <Outlet />
              </div>
            </Suspense>
            <OnboardingTour />
            {children}
          </div>
          {user && (
            <BottomNav role={user.role} onOpenMenu={() => setSidebar(true)} />
          )}
          {user && shortcutsOpen && (
            <ShortcutsDialog
              open
              shortcuts={shortcuts}
              onClose={closeShortcuts}
            />
          )}
        </div>
      </div>
    </ThemeContext.Provider>
  );
}

Layout.propTypes = {
  bg: ProtoTypes.string,
  overlay: ProtoTypes.node,
  children: ProtoTypes.node,
};

export default Layout;
