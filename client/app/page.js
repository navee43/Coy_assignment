import Logo from "@/components/Logo";

// Placeholder for Coy's existing Home tab. Intentionally left blank.
export default function HomePage() {
  return (
    <div className="page">
      <header className="top-bar">
        <Logo />
      </header>
      <div className="home-blank" aria-label="Home (placeholder)" />
    </div>
  );
}
