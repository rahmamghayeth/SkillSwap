function dateFor(iso) {
  return iso ? new Date(iso) : null;
}

function sameDay(first, second) {
  return first.getFullYear() === second.getFullYear() && first.getMonth() === second.getMonth() && first.getDate() === second.getDate();
}

export function relativeTime(iso) {
  const date = dateFor(iso);
  if (!date || Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const minutes = Math.floor((now - date) / 60000);
  if (minutes < 1) return "À l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24 && sameDay(now, date)) return `il y a ${hours} h`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(yesterday, date)) return "Hier";
  return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function dayLabel(iso) {
  const date = dateFor(iso);
  if (!date || Number.isNaN(date.getTime())) return "";
  const now = new Date();
  if (sameDay(now, date)) return "Aujourd'hui";
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(yesterday, date)) return "Hier";
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

export function hourLabel(iso) {
  const date = dateFor(iso);
  return !date || Number.isNaN(date.getTime()) ? "" : date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", hour12: false });
}
