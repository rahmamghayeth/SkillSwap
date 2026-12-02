import { skillCategories, skillLevels, skillTypes } from "../../data/skillOptions";
import { inputBase } from "../../styles";

export default function SkillFilters({ filters, onChange }) {
  function updateFilter(name, value) {
    onChange({ ...filters, [name]: value });
  }

  return (
    <div className="rounded-xl border border-line bg-surface p-5">
      <div className="grid gap-4 lg:grid-cols-[1fr_auto_15rem_15rem] lg:items-end">
        <div>
          <label htmlFor="skill-search" className="block text-sm font-semibold text-ink">Rechercher une annonce</label>
          <div className="relative mt-1.5"><i className="fa-solid fa-magnifying-glass pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden="true" /><input id="skill-search" type="search" value={filters.q} onChange={(event) => updateFilter("q", event.target.value)} placeholder="Compétence, titre ou description" className={inputBase + " pl-11"} /></div>
        </div>
        <div>
          <span className="block text-sm font-semibold text-ink">Type d'annonce</span>
          <div className="mt-1.5 flex rounded-lg border border-line p-1" role="group" aria-label="Type d'annonce"><button type="button" className={filters.type === "" ? "rounded-md bg-brand px-3 py-2 text-sm font-semibold text-ink focus:outline-none focus:ring-4 focus:ring-brand-soft" : "rounded-md px-3 py-2 text-sm font-semibold text-ink-soft hover:bg-canvas focus:outline-none focus:ring-4 focus:ring-brand-soft"} aria-pressed={filters.type === ""} onClick={() => updateFilter("type", "")}>Tous</button>{skillTypes.map((type) => <button key={type.value} type="button" className={filters.type === type.value ? "rounded-md bg-brand px-3 py-2 text-sm font-semibold text-ink focus:outline-none focus:ring-4 focus:ring-brand-soft" : "rounded-md px-3 py-2 text-sm font-semibold text-ink-soft hover:bg-canvas focus:outline-none focus:ring-4 focus:ring-brand-soft"} aria-pressed={filters.type === type.value} onClick={() => updateFilter("type", type.value)}>{type.label}</button>)}</div>
        </div>
        <div>
          <label htmlFor="skill-category" className="block text-sm font-semibold text-ink">Catégorie</label>
          <select id="skill-category" value={filters.category} onChange={(event) => updateFilter("category", event.target.value)} className={inputBase + " mt-1.5"}><option value="">Toutes les catégories</option>{skillCategories.map((category) => <option key={category.value} value={category.value}>{category.label}</option>)}</select>
        </div>
        <div>
          <label htmlFor="skill-level" className="block text-sm font-semibold text-ink">Niveau</label>
          <select id="skill-level" value={filters.level} onChange={(event) => updateFilter("level", event.target.value)} className={inputBase + " mt-1.5"}><option value="">Tous les niveaux</option>{skillLevels.map((level) => <option key={level.value} value={level.value}>{level.label}</option>)}</select>
        </div>
      </div>
    </div>
  );
}
