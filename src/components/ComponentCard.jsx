import StatusChip from "./StatusChip";

const STATUS_STYLES = {
  RECYCLABLE: {
    background: "#F0FAF3",
    border: "rgba(45,122,58,0.25)",
  },
  CHECK_LOCALLY: {
    background: "#FFFBEB",
    border: "rgba(180,83,9,0.25)",
  },
  GENERAL_WASTE: {
    background: "#FFF5F5",
    border: "rgba(185,28,28,0.25)",
  },
};

/**
 * Card that shows one packaging component with its recycling status.
 *
 * @param {{
 *   name: string,
 *   materialName: string,
 *   status: "RECYCLABLE"|"CHECK_LOCALLY"|"GENERAL_WASTE",
 *   prepNote?: string|null,
 *   index?: number,
 * }} props
 */
export default function ComponentCard({ name, materialName, status, prepNote, index = 0 }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.GENERAL_WASTE;
  const delay = index * 100;

  return (
    <div
      style={{
        background: style.background,
        border: `1px solid ${style.border}`,
        borderRadius: 12,
        padding: 16,
        opacity: 0,
        animation: `fadeInUp 0.3s ease-out ${delay}ms forwards`,
      }}
    >
      {/* Top row: name + chip */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          flexWrap: "wrap",
        }}
      >
        <span
          style={{
            fontSize: 16,
            fontWeight: 600,
            color: "#111827",
            lineHeight: 1.3,
          }}
        >
          {name}
        </span>
        <StatusChip status={status} />
      </div>

      {/* Material label */}
      <p
        style={{
          fontSize: 12,
          color: "#9CA3AF",
          marginTop: 4,
          marginBottom: prepNote ? 8 : 0,
        }}
      >
        {materialName}
      </p>

      {/* Prep note */}
      {prepNote && (
        <p
          style={{
            fontSize: 14,
            color: "#6B7280",
            fontStyle: "italic",
            margin: 0,
            lineHeight: 1.5,
          }}
        >
          {prepNote}
        </p>
      )}
    </div>
  );
}
