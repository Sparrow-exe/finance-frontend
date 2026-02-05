export type TabItem = { key: string; label: string; count?: number };

export function Tabs(props: {
  items: TabItem[];
  activeKey: string;
  onChange: (key: string) => void;
}) {
  const { items, activeKey, onChange } = props;

  return (
    <div className="tabs" role="tablist" aria-label="Tabs">
      {items.map((t) => {
        const active = t.key === activeKey;
        return (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={active}
            className={active ? "tab active" : "tab"}
            onClick={() => onChange(t.key)}
          >
            {t.label}
            {typeof t.count === "number" ? (
              <span className="pill" style={{ marginLeft: 8 }}>
                {t.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

