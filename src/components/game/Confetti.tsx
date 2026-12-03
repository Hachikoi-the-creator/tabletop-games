export function Confetti() {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden
    >
      {Array.from({ length: 18 }, (_, index) => (
        <span
          key={index}
          className={`animate-confetti absolute top-0 size-2 rounded-full ${index % 3 === 0 ? "bg-primary" : index % 3 === 1 ? "bg-secondary" : "bg-accent"}`}
          style={{
            left: `${(index * 53) % 100}%`,
            animationDelay: `${(index % 6) * 70}ms`,
          }}
        />
      ))}
    </div>
  );
}
