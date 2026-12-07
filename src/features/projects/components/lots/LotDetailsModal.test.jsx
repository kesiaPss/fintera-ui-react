// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import * as matchers from "@testing-library/jest-dom/matchers";
import LotDetailsModal from "./LotDetailsModal";

expect.extend(matchers);
afterEach(cleanup);

vi.mock("@/contexts/LocaleContext", () => {
  const t = (key) => key;
  return { useLocale: () => ({ t }) };
});

vi.mock("../../../../shared/utils/statusUtils", () => ({
  getStatusLabel: (value) => value,
}));

vi.mock("../../api", () => ({
  projectsApi: { listLotPhotos: vi.fn() },
}));

import { projectsApi } from "../../api";

const baseLot = {
  id: 239,
  name: "Lote 239",
  project_name: "Residencial Nueva Vista",
  status: "available",
  length: 20,
  width: 10,
  area: 286.2, // unit-native: 200 m² = 286.2 varas²
  price: 28620,
  effective_price: 28620,
  measurement_unit: "vara2",
};

describe("LotDetailsModal", () => {
  it("renders the unit-native area and meter dimensions verbatim", () => {
    render(<LotDetailsModal lot={baseLot} onClose={() => {}} />);

    expect(screen.getByText(/10 × 20 m/)).toBeInTheDocument();
    expect(screen.getByText(/286.2 varas²/)).toBeInTheDocument();
    expect(screen.getByText(/28,620/)).toBeInTheDocument();
  });

  it("shows the override area as stored", () => {
    render(
      <LotDetailsModal
        lot={{ ...baseLot, override_area: 300, effective_price: 30000 }}
        onClose={() => {}}
      />
    );

    expect(screen.getByText(/300 varas²/)).toBeInTheDocument();
    expect(screen.getByText(/30,000/)).toBeInTheDocument();
  });

  it("loads the lot photo when the lot carries no photo data", async () => {
    projectsApi.listLotPhotos.mockResolvedValue({
      photos: [{ id: 1, position: 0, url: "/uploads/lots/239-photo.jpg" }],
    });

    render(
      <LotDetailsModal lot={baseLot} projectId={9} onClose={vi.fn()} />
    );

    expect(projectsApi.listLotPhotos).toHaveBeenCalledWith(9, 239);
    const image = await screen.findByRole("img");
    expect(image.getAttribute("src")).toContain("/uploads/lots/239-photo.jpg");
  });

  it("keeps the placeholder when the lot has no photos", async () => {
    projectsApi.listLotPhotos.mockResolvedValue({ photos: [] });

    render(
      <LotDetailsModal lot={baseLot} projectId={9} onClose={vi.fn()} />
    );

    await waitFor(() =>
      expect(projectsApi.listLotPhotos).toHaveBeenCalledTimes(1)
    );
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("keeps the placeholder when loading the lot photos fails", async () => {
    projectsApi.listLotPhotos.mockRejectedValue(new Error("boom"));

    render(
      <LotDetailsModal lot={baseLot} projectId={9} onClose={vi.fn()} />
    );

    await waitFor(() =>
      expect(projectsApi.listLotPhotos).toHaveBeenCalledTimes(1)
    );
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText("Lote 239")).toBeInTheDocument();
  });

  it("does not call the photos endpoint when the lot already has photo data", () => {
    projectsApi.listLotPhotos.mockResolvedValue({ photos: [] });

    render(
      <LotDetailsModal
        lot={{ ...baseLot, cover_photo_url: "/uploads/lots/239-cover.jpg" }}
        projectId={9}
        onClose={vi.fn()}
      />
    );

    expect(projectsApi.listLotPhotos).not.toHaveBeenCalled();
    const image = screen.getByRole("img");
    expect(image.getAttribute("src")).toContain("/uploads/lots/239-cover.jpg");
  });
});
