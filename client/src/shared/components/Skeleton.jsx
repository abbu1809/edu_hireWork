/**
 * Placeholder shapes shown while a section loads, sized like the content they stand in for
 * so the layout doesn't jump when data arrives.
 * variant: "rows" (table) · "list" (avatar rows) · "cards" (grid) · "kanban" (pipeline) · "kv" (label/value panel)
 */
const Bar = ({ w = "100%", h = 12, r, style }) => (
  <span className="skeleton sk-bar" style={{ width: w, height: h, borderRadius: r, ...style }} />
);

const ROW_WIDTHS = [["22%", "34%", "14%", "12%"], ["18%", "40%", "10%", "14%"], ["26%", "28%", "16%", "10%"]];

export default function Skeleton({ variant = "rows", count }) {
  if (variant === "cards") {
    return (
      <div className="sk-grid" aria-hidden="true">
        {Array.from({ length: count || 6 }, (_, i) => (
          <div key={i} className="sk-card">
            <div className="sk-line">
              <Bar w={40} h={40} r={999} />
              <span className="sk-stack">
                <Bar w="60%" h={13} />
                <Bar w="40%" h={10} />
              </span>
            </div>
            <Bar w="90%" h={10} />
            <Bar w="70%" h={10} />
            <Bar w={96} h={28} r={8} style={{ marginTop: 4 }} />
          </div>
        ))}
      </div>
    );
  }

  if (variant === "kanban") {
    return (
      <div className="sk-kanban" aria-hidden="true">
        {Array.from({ length: count || 4 }, (_, c) => (
          <div key={c} className="sk-col">
            <Bar w="45%" h={12} />
            {Array.from({ length: 3 - (c % 2) }, (_, i) => (
              <div key={i} className="sk-card">
                <Bar w="70%" h={12} />
                <Bar w="50%" h={10} />
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }

  if (variant === "kv") {
    return (
      <div className="list-box sk-kv" aria-hidden="true">
        {Array.from({ length: count || 4 }, (_, i) => (
          <div key={i} className="sk-line" style={{ justifyContent: "space-between" }}>
            <Bar w="30%" h={11} />
            <Bar w={i % 2 ? "22%" : "14%"} h={11} />
          </div>
        ))}
      </div>
    );
  }

  if (variant === "list") {
    return (
      <div className="list-box" aria-hidden="true">
        {Array.from({ length: count || 5 }, (_, i) => (
          <div key={i} className="sk-row sk-line">
            <Bar w={32} h={32} r={999} />
            <span className="sk-stack">
              <Bar w={["46%", "58%", "38%"][i % 3]} h={12} />
              <Bar w={["70%", "52%", "64%"][i % 3]} h={10} />
            </span>
            <Bar w={52} h={10} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="list-box" aria-hidden="true">
      <div className="sk-row sk-head">
        {["16%", "22%", "12%", "10%"].map((w, i) => <Bar key={i} w={w} h={9} />)}
      </div>
      {Array.from({ length: count || 6 }, (_, i) => (
        <div key={i} className="sk-row">
          {ROW_WIDTHS[i % 3].map((w, j) => <Bar key={j} w={w} h={11} />)}
        </div>
      ))}
    </div>
  );
}

