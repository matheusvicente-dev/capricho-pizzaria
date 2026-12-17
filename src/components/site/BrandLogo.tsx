export function BrandLogo({ className = "" }: { className?: string }) {
  return (
    <img
      src="/favicon.png"
      alt="Capricho Pizzaria Logo"
      className={`object-contain ${className}`}
    />
  );
}
