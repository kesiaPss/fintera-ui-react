import { memo } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { Banner } from "@/shared/ui";

const ClosingInsight = memo(({ insight, t }) => {
  if (!insight) return null;
  return (
    <Banner
      tone="info"
      action={
        <Link
          to={insight.link}
          className="shrink-0 whitespace-nowrap text-label font-bold text-info hover:underline"
        >
          {t("analytics.viewProject")} <span aria-hidden="true">→</span>
        </Link>
      }
    >
      {insight.text}
    </Banner>
  );
});

ClosingInsight.displayName = "ClosingInsight";

ClosingInsight.propTypes = {
  insight: PropTypes.shape({
    text: PropTypes.string.isRequired,
    link: PropTypes.string.isRequired,
  }),
  t: PropTypes.func.isRequired,
};

export default ClosingInsight;
