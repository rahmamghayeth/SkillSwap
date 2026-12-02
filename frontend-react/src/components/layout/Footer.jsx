export default function Footer() {
  return (
    <footer className="mt-auto bg-footer">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3 sm:px-8">
        <div>
          <h2 className="font-bold text-ink">SkillSwap</h2>
          <p className="mt-2 text-sm text-ink-soft">Apprendre ensemble, simplement.</p>
        </div>
        <div>
          <h2 className="font-bold text-ink">Plateforme</h2>
          <p className="mt-2 text-sm text-ink-soft">Échanges de compétences entre étudiants.</p>
        </div>
        <div>
          <h2 className="font-bold text-ink">Communauté</h2>
          <p className="mt-2 text-sm text-ink-soft">Respect, curiosité et entraide.</p>
        </div>
      </div>
      <div className="border-t border-ink/10 px-4 py-4 text-center text-xs text-ink-soft">© SkillSwap</div>
    </footer>
  );
}
