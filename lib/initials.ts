// "Mohd Mudassir Azmi" -> "MMA"
export function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

// Two letters for tight spaces (favicon): first and last word -> "MA"
export function shortInitials(name: string) {
  const all = initialsOf(name);
  return all.length > 2 ? all[0] + all[all.length - 1] : all;
}
