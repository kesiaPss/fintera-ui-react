import PropTypes from "prop-types";

/**
 * Section rule for the Analytics page: an uppercase eyebrow (EN EL PERIODO /
 * HOY) plus the effective-range or snapshot context line.
 */
export default function SectionHeading({ title, caption, marker }) {
  return (
    <div
      role="heading"
      aria-level={2}
      className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-line pb-2"
    >
      <h2 className="text-micro font-bold uppercase tracking-[0.12em] text-ink-3">
        {title}
      </h2>
      {marker && (
        <span className="rounded-full bg-brand-soft px-2 py-0.5 text-micro font-bold text-brand-strong">
          {marker}
        </span>
      )}
      {caption && (
        <span className="text-micro font-medium text-ink-3">{caption}</span>
      )}
    </div>
  );
}

SectionHeading.propTypes = {
  title: PropTypes.string.isRequired,
  caption: PropTypes.string,
  marker: PropTypes.string,
};
