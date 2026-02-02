// finance-frontend/src/components/PageHeader.tsx
export function PageHeader(props: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="page-header">
      <div className="page-header-left">
        <h2 className="page-title">{props.title}</h2>
        {props.subtitle && <div className="page-subtitle">{props.subtitle}</div>}
      </div>
      {props.right && <div className="page-header-right">{props.right}</div>}
    </div>
  );
}
