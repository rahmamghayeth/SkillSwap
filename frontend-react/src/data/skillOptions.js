export const skillTypes = [
  { value: "offered", label: "Je propose" },
  { value: "wanted", label: "Je cherche" }
];

export const skillLevels = [
  { value: "beginner", label: "Débutant" },
  { value: "intermediate", label: "Intermédiaire" },
  { value: "advanced", label: "Avancé" },
  { value: "expert", label: "Expert" }
];

export const availabilityDays = [
  { value: "monday", label: "Lundi", shortLabel: "Lun." },
  { value: "tuesday", label: "Mardi", shortLabel: "Mar." },
  { value: "wednesday", label: "Mercredi", shortLabel: "Mer." },
  { value: "thursday", label: "Jeudi", shortLabel: "Jeu." },
  { value: "friday", label: "Vendredi", shortLabel: "Ven." },
  { value: "saturday", label: "Samedi", shortLabel: "Sam." },
  { value: "sunday", label: "Dimanche", shortLabel: "Dim." }
];

export const timeSlots = [
  { value: "morning", label: "Matin" },
  { value: "afternoon", label: "Après-midi" },
  { value: "evening", label: "Soir" },
  { value: "flexible", label: "Flexible" }
];

export const skillCategories = [
  { value: "technology", label: "Technologie", icon: "fa-solid fa-laptop-code", background: "#ede9fe", color: "#6d28d9" },
  { value: "music", label: "Musique", icon: "fa-solid fa-music", background: "#f3e8ff", color: "#7e22ce" },
  { value: "languages", label: "Langues", icon: "fa-solid fa-language", background: "#fff0db", color: "#c2410c" },
  { value: "art_design", label: "Art & Design", icon: "fa-solid fa-palette", background: "#fae8ff", color: "#a21caf" },
  { value: "sports", label: "Sport", icon: "fa-solid fa-dumbbell", background: "#ffedd5", color: "#c2410c" },
  { value: "cooking", label: "Cuisine", icon: "fa-solid fa-utensils", background: "#fef3c7", color: "#b45309" },
  { value: "sciences", label: "Sciences", icon: "fa-solid fa-flask", background: "#ede9fe", color: "#7c3aed" },
  { value: "literature", label: "Littérature", icon: "fa-solid fa-book", background: "#fff7ed", color: "#ea580c" },
  { value: "other", label: "Autres", icon: "fa-solid fa-star", background: "#f3e8ff", color: "#9333ea" }
];

export const categoryByValue = Object.fromEntries(skillCategories.map((category) => [category.value, category]));
export const typeByValue = Object.fromEntries(skillTypes.map((type) => [type.value, type]));
export const levelByValue = Object.fromEntries(skillLevels.map((level) => [level.value, level]));
export const dayByValue = Object.fromEntries(availabilityDays.map((day) => [day.value, day]));
export const timeSlotByValue = Object.fromEntries(timeSlots.map((slot) => [slot.value, slot]));

export const exchangeStatuses = [
  { value: "pending", label: "En attente", className: "inline-flex items-center gap-1 rounded-full border border-wanted-line bg-wanted-bg px-3 py-1 text-xs font-semibold text-ink" },
  { value: "accepted", label: "Acceptée", className: "inline-flex items-center gap-1 rounded-full bg-offered-bg px-3 py-1 text-xs font-semibold text-ink" },
  { value: "rejected", label: "Refusée", className: "inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700" },
  { value: "cancelled", label: "Annulée", className: "inline-flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-ink-soft" },
  { value: "completed", label: "Terminée", icon: "fa-solid fa-check rounded-full bg-brand px-1 py-0.5 text-[10px] text-ink", className: "inline-flex items-center gap-1 rounded-full bg-brand-tint px-3 py-1 text-xs font-semibold text-ink" }
];

export const exchangeStatusByValue = Object.fromEntries(exchangeStatuses.map((status) => [status.value, status]));

export const reportReasons = [
  { value: "spam", label: "Spam" },
  { value: "harassment", label: "Harcèlement" },
  { value: "inappropriate_content", label: "Contenu inapproprié" },
  { value: "fake_profile", label: "Faux profil" },
  { value: "other", label: "Autre" }
];

export const reportReasonByValue = Object.fromEntries(reportReasons.map((reason) => [reason.value, reason]));
export const reportStatuses = [
  { value: "open", label: "Ouvert", className: "inline-flex rounded-full border border-wanted-line bg-wanted-bg px-3 py-1 text-xs font-semibold text-ink" },
  { value: "resolved", label: "Résolu", className: "inline-flex rounded-full bg-offered-bg px-3 py-1 text-xs font-semibold text-ink" },
  { value: "dismissed", label: "Rejeté", className: "inline-flex rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-ink-soft" }
];
export const reportStatusByValue = Object.fromEntries(reportStatuses.map((status) => [status.value, status]));
