export function PulseLogo({ title = "Mirevana" }: { title?: string }) {
  return (
    <span className="pulse-logo">
      <img alt="" height={44} src="/mirevana-logo.png" width={72} />
      <span>{title}</span>
    </span>
  );
}
