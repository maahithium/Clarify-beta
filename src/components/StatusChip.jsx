/**
 * Status chip for recycling classifications.
 * Variants: "RECYCLABLE" | "CHECK_LOCALLY" | "GENERAL_WASTE"
 */

const VARIANTS = {
  RECYCLABLE: {
    background: "#E8F5ED",
    color: "#2D7A3A",
    label: "RECYCLABLE",
  },
  CHECK_LOCALLY: {
    background: "#FEF3C7",
    color: "#B45309",
    label: "CHECK LOCALLY",
  },
  GENERAL_WASTE: {
    background: "#FEE2E2",
    color: "#B91C1C",
    label: "GENERAL WASTE",
  },
};

/**
 * @param {{ status: "RECYCLABLE"|"CHECK_LOCALLY"|"GENERAL_WASTE" }} props
 */
export default function StatusChip({ status }) {
  const variant = VARIANTS[status] || VARIANTS.GENERAL_WASTE;

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        height: 28,
        paddingLeft: 10,
        paddingRight: 10,
        borderRadius: 9999,
        background: variant.background,
        color: variant.color,
        fontSize: 12,
        fontWeight: 500,
        letterSpacing: "0.04em",
        whiteSpace: "nowrap",
        userSelect: "none",
      }}
    >
      {/* Filled dot */}
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: "50%",
          background: variant.color,
          flexShrink: 0,
        }}
      />
      {variant.label}
    </span>
  );
}
