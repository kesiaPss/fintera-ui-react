// @vitest-environment jsdom
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";
import LotDetailsModal from "./LotDetailsModal";

expect.extend(matchers);

vi.mock("../../../../contexts/LocaleContext", () => ({
  useLocale: () => ({ t: (key) => key, locale: "en" }),
}));

vi.mock("../../api", () => ({
  projectsApi: { listLotPhotos: vi.fn() },
}));

import { projectsApi } from "../../api";

const lot = {
  id: 3,
  project_name: "Portal Mar de Plata",
  name: "Lote 3",
  status: "available",
  width: 15,
  length: 20,
  measurement_unit: "m2",
  area: 300,
  price: 750000,
  code: "PMP-L03",
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("LotDetailsModal", () => {
  it("renders the sheet facts, price, and admin actions", () => {
    const onReserve = vi.fn();
    const onEdit = vi.fn();

    render(
      <LotDetailsModal
        lot={lot}
        onClose={vi.fn()}
        onReserve={onReserve}
        onEdit={onEdit}
        isAdmin
      />
    );

    expect(screen.getByRole("heading", { name: "Lote 3" })).toBeInTheDocument();
    expect(screen.getByText("PMP-L03")).toBeInTheDocument();
    expect(screen.getByText("750,000 HNL")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "projects.reserveLot" })
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "lots.editLot" }));
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onReserve).not.toHaveBeenCalled();
  });

  it("offers the reserve action to sellers", () => {
    const onReserve = vi.fn();

    render(
      <LotDetailsModal
        lot={lot}
        onClose={vi.fn()}
        onReserve={onReserve}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "projects.reserveLot" }));
    expect(onReserve).toHaveBeenCalledTimes(1);
  });

  it("does not offer the reserve action for a reserved lot", () => {
    render(
      <LotDetailsModal
        lot={{ ...lot, status: "reserved", reserved_by: "Ana Pérez" }}
        onClose={vi.fn()}
        onReserve={vi.fn()}
      />
    );

    expect(screen.getByText("Ana Pérez")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "projects.reserveLot" })
    ).not.toBeInTheDocument();
  });

  it("loads the lot photo when the lot carries no photo data", async () => {
    projectsApi.listLotPhotos.mockResolvedValue({
      photos: [{ id: 1, position: 0, url: "/uploads/lots/3-photo.jpg" }],
    });

    render(
      <LotDetailsModal lot={lot} projectId={9} onClose={vi.fn()} />
    );

    expect(projectsApi.listLotPhotos).toHaveBeenCalledWith(9, 3);
    const image = await screen.findByRole("img");
    expect(image.getAttribute("src")).toContain("/uploads/lots/3-photo.jpg");
  });

  it("keeps the placeholder when the lot has no photos", async () => {
    projectsApi.listLotPhotos.mockResolvedValue({ photos: [] });

    render(
      <LotDetailsModal lot={lot} projectId={9} onClose={vi.fn()} />
    );

    await waitFor(() =>
      expect(projectsApi.listLotPhotos).toHaveBeenCalledTimes(1)
    );
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("keeps the placeholder when loading the lot photos fails", async () => {
    projectsApi.listLotPhotos.mockRejectedValue(new Error("boom"));

    render(
      <LotDetailsModal lot={lot} projectId={9} onClose={vi.fn()} />
    );

    await waitFor(() =>
      expect(projectsApi.listLotPhotos).toHaveBeenCalledTimes(1)
    );
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText("Lote 3")).toBeInTheDocument();
  });

  it("does not call the photos endpoint when the lot already has photo data", () => {
    projectsApi.listLotPhotos.mockResolvedValue({ photos: [] });

    render(
      <LotDetailsModal
        lot={{ ...lot, cover_photo_url: "/uploads/lots/3-cover.jpg" }}
        projectId={9}
        onClose={vi.fn()}
      />
    );

    expect(projectsApi.listLotPhotos).not.toHaveBeenCalled();
    const image = screen.getByRole("img");
    expect(image.getAttribute("src")).toContain("/uploads/lots/3-cover.jpg");
  });
});
