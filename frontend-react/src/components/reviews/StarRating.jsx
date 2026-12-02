export default function StarRating({ value = 0, onChange, label = "Note" }) {
  const rating = Math.max(0, Math.min(5, Number(value) || 0));

  if (!onChange) {
    return <span className="inline-flex items-center gap-1 text-amber-500" aria-label={`${rating} sur 5`}>{[1, 2, 3, 4, 5].map((star) => <i key={star} className={star <= Math.round(rating) ? "fa-solid fa-star" : "fa-regular fa-star"} aria-hidden="true" />)}</span>;
  }

  return <div role="radiogroup" aria-label={label} className="flex gap-1">{[1, 2, 3, 4, 5].map((star) => <label key={star} className="cursor-pointer rounded focus-within:outline-none focus-within:ring-4 focus-within:ring-brand-soft"><input type="radio" name="review-rating" value={star} checked={rating === star} onChange={() => onChange(star)} className="sr-only" /><i className={star <= rating ? "fa-solid fa-star text-amber-500" : "fa-regular fa-star text-amber-500"} aria-hidden="true" /></label>)}</div>;
}
