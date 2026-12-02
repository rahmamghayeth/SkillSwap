import Avatar from "../common/Avatar";
import Button from "../common/Button";
import { categoryByValue, levelByValue } from "../../data/skillOptions";
import { card } from "../../styles";

function SkillChips({ skills }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {skills.map((skill) => {
        const category = categoryByValue[skill.category] || categoryByValue.other;
        const level = levelByValue[skill.level]?.label || "Niveau non précisé";
        return <span key={skill.id} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-ink" style={{ backgroundColor: category.background }}><i className={category.icon} style={{ color: category.color }} aria-hidden="true" /><span>{skill.name}</span><span className="font-normal text-ink-soft">· {level}</span></span>;
      })}
    </div>
  );
}

function MatchBadge({ match }) {
  if (match.matchType === "mutual") return <span className="inline-flex items-center gap-1.5 rounded-full bg-offered-bg px-3 py-1 text-xs font-semibold text-ink"><i className="fa-solid fa-check rounded-full bg-brand px-1 py-0.5 text-[10px] text-ink" aria-hidden="true" />Échange mutuel</span>;
  if (match.canTeachYou?.length) return <span className="rounded-full bg-offered-bg px-3 py-1 text-xs font-semibold text-ink">Peut vous apprendre</span>;
  return <span className="rounded-full border border-wanted-line bg-wanted-bg px-3 py-1 text-xs font-semibold text-ink">Intéressé par vos compétences</span>;
}

export default function MatchCard({ match, onViewProfile, onPropose, proposeDisabled = false }) {
  const user = match.user || {};

  return (
    <article className={`${card} flex h-full flex-col p-5`}>
      <header className="flex items-start gap-3">
        <Avatar user={user} size="md" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-bold text-ink">{user.firstName} {user.lastName}</h2>
          <p className="mt-1 text-sm text-ink-soft">{[user.city, user.university].filter(Boolean).join(" · ") || "Informations non renseignées"}</p>
        </div>
        <MatchBadge match={match} />
      </header>
      {match.canTeachYou?.length > 0 && <section className="mt-5"><h3 className="text-sm font-semibold text-ink">Peut vous apprendre</h3><SkillChips skills={match.canTeachYou} /></section>}
      {match.wantsFromYou?.length > 0 && <section className="mt-5"><h3 className="text-sm font-semibold text-ink">Cherche à apprendre de vous</h3><SkillChips skills={match.wantsFromYou} /></section>}
      <footer className="mt-auto flex flex-wrap gap-3 pt-6">
        <Button type="button" variant="secondary" className="px-4 py-2 text-sm" onClick={() => onViewProfile(user.id)}>Voir le profil</Button>
        <Button type="button" className="px-4 py-2 text-sm" disabled={proposeDisabled} title={proposeDisabled ? "Réservé aux étudiants" : undefined} onClick={() => onPropose?.(match)}>Proposer un échange</Button>
      </footer>
    </article>
  );
}
