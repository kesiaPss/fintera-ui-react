import { render, screen, cleanup, fireEvent, waitFor } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";

import Layout from "./Layout";
import AuthContext from "../../contexts/AuthContext";

expect.extend(matchers);
afterEach(cleanup);

vi.mock("../sidebar", () => ({
  Sidebar: ({ handleActive }) => (
    <button type="button" onClick={handleActive}>
      toggle-sidebar
    </button>
  ),
}));

vi.mock("../overlays", () => ({
  Overlay: () => <div data-testid="overlay" />,
  OnboardingTour: () => null,
}));

vi.mock("../header", () => ({
  HeaderOne: () => <header>HeaderOne</header>,
  HeaderTwo: () => <header>HeaderTwo</header>,
}));

vi.mock("./BottomNav", () => ({
  default: () => <nav>BottomNav</nav>,
}));

vi.mock("../../contexts/LocaleContext", () => ({
  useLocale: () => ({
    t: (key, params) => (params ? `${key}:${JSON.stringify(params)}` : key),
    locale: "en",
  }),
}));

const showToastMock = vi.hoisted(() => vi.fn());
vi.mock("../../contexts/ToastContext", () => ({
  useToast: () => ({ showToast: showToastMock }),
}));

const user = { id: 1, role: "admin", full_name: "Admin" };

const renderLayout = (authOverrides = {}) =>
  render(
    <AuthContext.Provider
      value={{ user, logout: vi.fn(), ...authOverrides }}
    >
      <BrowserRouter>
        <Layout>
          <div>Content</div>
        </Layout>
      </BrowserRouter>
    </AuthContext.Provider>
  );

beforeEach(() => {
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    writable: true,
    value: 1440,
  });
});

describe("Layout shell", () => {
  it("opens the desktop sidebar by default and toggles it", () => {
    const { container } = renderLayout();
    const wrapper = container.querySelector(".layout-wrapper");

    expect(wrapper).toHaveClass("active");

    fireEvent.click(screen.getByText("toggle-sidebar"));
    expect(wrapper).not.toHaveClass("active");
  });

  it("paints the shell with canvas and surface tokens", () => {
    const { container } = renderLayout();
    expect(container.querySelector(".layout-wrapper")).toHaveClass("bg-canvas");
    expect(container.querySelector(".body-wrapper")).toHaveClass(
      "bg-canvas",
      "min-h-screen"
    );
  });

  it("shows the impersonation banner and returns to admin", async () => {
    const stopImpersonating = vi.fn().mockResolvedValue({ success: true });
    renderLayout({ impersonating: true, stopImpersonating });

    expect(
      screen.getByText('impersonation.banner:{"name":"Admin"}')
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText("impersonation.return"));

    expect(stopImpersonating).toHaveBeenCalled();
    await waitFor(() =>
      expect(showToastMock).toHaveBeenCalledWith(
        "impersonation.returned",
        "success"
      )
    );
  });

  it("renders no banner when not impersonating", () => {
    renderLayout();
    expect(screen.queryByText(/^impersonation\.banner/)).toBeNull();
  });

  it("notices the user when a 401 auto-restored the admin session", () => {
    renderLayout({ impersonating: false });

    window.dispatchEvent(new CustomEvent("impersonation:auto-restored"));

    expect(showToastMock).toHaveBeenCalledWith(
      "impersonation.expired",
      "info"
    );
  });
});
