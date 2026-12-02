import { categoryByValue, dayByValue, levelByValue, timeSlotByValue, typeByValue } from "../../data/skillOptions";
import { card } from "../../styles";

function availabilityLabel(availability) {
  const days = availability?.days?.map((day) => dayByValue[day]?.shortLabel).filter(Boolean) || [];
  const slot = timeSlotByValue[availability?.timeSlot]?.label || "Flexible";
  return `${days.length ? days.join(" · ") : "Tous les jours"} · ${slot}`;
}

export default function SkillCard({ skill, actions, onViewOwner }) {
  const category = categoryByValue[skill.category] || categoryByValue.other;
  const type = typeByValue[skill.type];
  const level = levelByValue[skill.level];
  const ownerName = skill.owner ? `${skill.owner.firstName} ${skill.owner.lastName}` : "";

  return (
    <article className={card + " flex h-full flex-col p-5"}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg" style={{ backgroundColor: category.background, color: category.color }} aria-label={category.label}>
          <i className={category.icon} aria-hidden="true" />
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <span className={skill.type === "wanted" ? "rounded-full border border-wanted-line bg-wanted-bg px-3 py-1 text-xs font-semibold text-ink" : "rounded-full bg-offered-bg px-3 py-1 text-xs font-semibold text-ink"}>{type?.label || "Annonce"}</span>
          <span className="rounded-full border border-line bg-canvas px-3 py-1 text-xs font-semibold text-ink-soft">{level?.label || "Niveau non précisé"}</span>
        </div>
      </div>
      <p className="mt-5 text-sm font-semibold text-ink-muted">{category.label}</p>
      <h2 className="mt-1 text-xl font-bold text-ink">{skill.title}</h2>
      <p className="mt-2 text-sm font-semibold text-ink">Compétence : {skill.name}</p>
      <p className="mt-3 line-clamp-3 text-sm text-ink-soft">{skill.description || "Aucune description."}</p>
      {skill.exchangeInReturn && <p className="mt-4 text-sm text-ink"><span className="font-semibold">En échange :</span> {skill.exchangeInReturn}</p>}
      <p className="mt-4 flex items-center gap-2 text-sm text-ink-soft"><i className="fa-regular fa-calendar" aria-hidden="true" /><span>{availabilityLabel(skill.availability)}</span></p>
      {actions && <div className="mt-5 flex flex-wrap gap-2">{actions}</div>}
      {skill.owner && <footer className="mt-auto flex items-center gap-3 border-t border-line pt-4"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-tint text-sm font-bold text-ink" aria-hidden="true">{skill.owner.firstName?.[0]}{skill.owner.lastName?.[0]}</span><p className="min-w-0 text-sm text-ink-soft">{onViewOwner ? <button type="button" onClick={() => onViewOwner(skill.owner.id)} className="block max-w-full truncate font-semibold text-ink underline-offset-2 hover:underline focus:outline-none focus:ring-4 focus:ring-brand-soft">{ownerName}</button> : <span className="block truncate font-semibold text-ink">{ownerName}</span>}<span>{skill.owner.city || "Ville non renseignée"}</span></p></footer>}
    </article>
  );
}
