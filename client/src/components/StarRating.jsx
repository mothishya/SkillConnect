import { Star } from "lucide-react";

export function Rating({ value, count }) {
  if (!count) return <span className="small muted">No ratings yet</span>;
  return (
    <span className="rating" aria-label={`Rated ${value} out of 5 from ${count} reviews`}>
      <Star aria-hidden="true" /> {Number(value).toFixed(1)} <span className="muted">({count})</span>
    </span>
  );
}

export function StarInput({ value, onChange }) {
  return (
    <div className="stars" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button type="button" key={n} className={n <= value ? "on" : ""} onClick={() => onChange(n)} role="radio" aria-checked={n === value} aria-label={`${n} star${n > 1 ? "s" : ""}`}>
          <Star />
        </button>
      ))}
    </div>
  );
}
