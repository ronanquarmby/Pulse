export function PulseLogo({ title = "Mirevana" }: { title?: string }) {
  return (
    <span className="pulse-logo">
      <img alt="" height={48} src="/mirevana-logo.png" width={48} />
      <span>{title}</span>
    </span>
  );
}
