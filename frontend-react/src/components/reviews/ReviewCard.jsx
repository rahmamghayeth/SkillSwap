import Avatar from "../common/Avatar";
import StarRating from "./StarRating";

export default function ReviewCard({ review }) {
  return <article className="border-b border-line py-4 last:border-b-0"><div className="flex gap-3"><Avatar user={review.reviewer} size="sm" /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold text-ink">{review.reviewer?.firstName} {review.reviewer?.lastName}</p><time className="text-xs text-ink-muted">{review.createdAt ? new Date(review.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : ""}</time></div><StarRating value={review.rating} />{review.comment && <p className="mt-2 whitespace-pre-wrap text-sm text-ink-soft">{review.comment}</p>}</div></div></article>;
}
