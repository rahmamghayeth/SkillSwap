import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Avatar from "../common/Avatar";
import Button from "../common/Button";
import Loader from "../common/Loader";
import Modal from "../common/Modal";
import { getUser } from "../../services/user.service";
import { listReviews } from "../../services/review.service";
import ReviewCard from "../reviews/ReviewCard";
import StarRating from "../reviews/StarRating";
import ReportModal from "../reports/ReportModal";
import useAuth from "../../hooks/useAuth";
import useMessaging from "../../hooks/useMessaging";

function memberSince(createdAt) {
  if (!createdAt) return "Date non renseignée";
  return new Date(createdAt).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
}

export default function UserProfileModal({ userId, onClose }) {
  const { user: currentUser } = useAuth();
  const messaging = useMessaging();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("loading");
  const [messageError, setMessageError] = useState("");
  const [reviews, setReviews] = useState([]);
  const [reviewsPage, setReviewsPage] = useState(1);
  const [reviewsPagination, setReviewsPagination] = useState(null);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reporting, setReporting] = useState(false);

  async function loadReviews(page, append = false) {
    setReviewsLoading(true);
    try {
      const response = await listReviews(userId, { page, limit: 5 });
      setReviews((current) => append ? [...current, ...response.reviews] : response.reviews);
      setReviewsPagination(response.pagination);
      setReviewsPage(page);
    } catch { if (!append) setReviews([]); } finally { setReviewsLoading(false); }
  }

  async function startConversation() {
    setMessageError("");
    try {
      const conversation = await messaging.startConversation(user.id);
      onClose();
      navigate(`/app/messages/${conversation.id}`);
    } catch (error) {
      setMessageError(error.code === "NOT_FOUND" ? "Cet étudiant n'est pas disponible." : "Impossible de démarrer la conversation.");
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    async function loadUser() {
      setStatus("loading");
      setUser(null);
      try {
        const response = await getUser(userId, { signal: controller.signal });
        if (!controller.signal.aborted) {
          setUser(response.user);
          setStatus("ready");
          listReviews(userId, { page: 1, limit: 5, signal: controller.signal }).then((reviewsResponse) => {
            if (!controller.signal.aborted) { setReviews(reviewsResponse.reviews); setReviewsPagination(reviewsResponse.pagination); setReviewsPage(1); }
          }).catch(() => { if (!controller.signal.aborted) setReviews([]); });
        }
      } catch (error) {
        if (!controller.signal.aborted) setStatus(error.status === 404 || error.code === "NOT_FOUND" ? "notFound" : "error");
      }
    }
    loadUser();
    return () => controller.abort();
  }, [userId]);

  return (
    <Modal title="Profil" onClose={onClose}>
      {status === "loading" && <Loader label="Chargement du profil…" />}
      {status === "notFound" && <p className="text-ink-soft">Ce profil n’est plus disponible.</p>}
      {status === "error" && <p role="alert" className="text-danger">Impossible de charger ce profil pour le moment.</p>}
      {status === "ready" && <div className="space-y-5"><div className="flex items-center gap-4"><Avatar user={user} size="lg" /><div><h3 className="text-xl font-bold text-ink">{user.firstName} {user.lastName}</h3><p className="mt-1 text-sm text-ink-soft">{[user.city, user.university].filter(Boolean).join(" · ") || "Informations non renseignées"}</p></div></div><div><h4 className="text-sm font-semibold text-ink">À propos</h4><p className="mt-1 whitespace-pre-wrap text-ink-soft">{user.bio || "Aucune bio."}</p></div><dl className="space-y-2 text-sm"><div className="flex justify-between gap-4"><dt className="font-semibold text-ink">Membre depuis</dt><dd className="text-right text-ink-soft">{memberSince(user.createdAt)}</dd></div><div className="flex justify-between gap-4"><dt className="font-semibold text-ink">Avis</dt><dd className="flex items-center gap-2 text-right text-ink-soft">{user.rating?.count ? <><StarRating value={user.rating.average} /><span>{user.rating.average} / 5 ({user.rating.count} avis)</span></> : "Pas encore d'avis"}</dd></div></dl><section><h4 className="text-sm font-semibold text-ink">Avis</h4>{reviewsLoading && <p className="mt-2 text-sm text-ink-muted">Chargement des avis…</p>}{!reviewsLoading && reviews.length === 0 && <p className="mt-2 text-sm text-ink-soft">Pas encore d'avis.</p>}{reviews.map((review) => <ReviewCard key={review.id} review={review} />)}{reviewsPagination?.page < reviewsPagination?.pages && <Button type="button" variant="secondary" className="mt-3 px-4 py-2 text-sm" onClick={() => loadReviews(reviewsPage + 1, true)} loading={reviewsLoading}>Voir plus</Button>}</section></div>}
      {messageError && <p role="alert" className="mt-4 text-sm text-danger">{messageError}</p>}
      <div className="mt-6 flex flex-wrap gap-3">{status === "ready" && currentUser?.role === "student" && currentUser.id !== user?.id && <><Button type="button" onClick={startConversation}>Envoyer un message</Button><Button type="button" variant="secondary" onClick={() => setReporting(true)}>Signaler</Button></>}<Button type="button" variant="secondary" onClick={onClose}>Fermer</Button></div>
      {reporting && <ReportModal user={user} onClose={() => setReporting(false)} />}
    </Modal>
  );
}
