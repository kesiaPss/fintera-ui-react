/**
 * Picks the closing cross-card insight: growth paired with remaining
 * inventory, never repeating the mora panel. Returns null when no project
 * qualifies.
 */
export function buildClosingInsight(performance, distribution, t) {
  const projects = Array.isArray(distribution?.projects)
    ? distribution.projects
    : [];
  const growthRows = (Array.isArray(performance) ? performance : []).filter(
    (row) =>
      row.has_previous_period !== false &&
      Number.isFinite(Number(row.growth_percentage)) &&
      Number(row.growth_percentage) > 0
  );
  if (growthRows.length === 0) return null;

  const byName = new Map(
    projects.map((project) => [String(project.project_id), project])
  );

  const withInventory = growthRows
    .map((row) => {
      const project = byName.get(String(row.project_id));
      const total = Number(project?.total) || 0;
      const available = Number(project?.available) || 0;
      return { row, project, total, available };
    })
    .filter((item) => item.total > 0 && item.available / item.total <= 0.5);

  const ranked = (
    withInventory.length > 0
      ? withInventory
      : growthRows.map((row) => ({
          row,
          project: byName.get(String(row.project_id)),
          total: 0,
          available: 0,
        }))
  ).sort(
    (a, b) => Number(b.row.growth_percentage) - Number(a.row.growth_percentage)
  );

  const best = ranked[0];
  if (!best) return null;

  const growth = Number(best.row.growth_percentage).toFixed(0);
  if (withInventory.length > 0) {
    return {
      text: t("analytics.insightGrowthInventory", {
        project: best.row.project_name,
        growth,
        available: best.available,
        total: best.total,
      }),
      link: `/projects/${best.row.project_id}`,
    };
  }
  return {
    text: t("analytics.insightGrowthOnly", {
      project: best.row.project_name,
      growth,
    }),
    link: `/projects/${best.row.project_id}`,
  };
}
