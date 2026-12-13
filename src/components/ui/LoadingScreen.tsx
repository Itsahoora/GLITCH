interface LoadingScreenProps {
  label?: string;
}

export function LoadingScreen({ label = "LOADING" }: LoadingScreenProps) {
  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <div className="loading-screen__glyph" aria-hidden="true" />
      <span className="loading-screen__label">{label}</span>
      <div className="loading-screen__bar" aria-hidden="true" />
    </div>
  );
}
