export default function Page({ title, subtitle, narrow = false, children }) {
  return (
    <div className={`page ${narrow ? "page-narrow" : ""}`}>
      <div className="page-head">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}
