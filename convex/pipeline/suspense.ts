// Deterministic rewrites applied to model code before it is saved.

const PACKAGE_FIXES: [RegExp, string][] = [
  [/from ["']react-router-dom["']/g, 'from "react-router"'],
  [/from ["']framer-motion["']/g, 'from "motion/react"'],
  [/from ["'](@[/]components[/]ui[/][^"']+|@[/]kit|maya-kit|@maya[/]ui|@maya[/]kit[/][^"']+)["']/g, 'from "@maya/kit"'],
];

const words = (name: string) => name.match(/[A-Z]?[a-z]+|[0-9]+|[A-Z]+(?![a-z])/g)?.map((word) => word.toLowerCase()) ?? [];

function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

export function nearestIcon(name: string, icons: string[]) {
  const wanted = words(name).filter((word) => !/^\d+$/.test(word));
  const score = (icon: string) => {
    const shared = words(icon).filter((word) => wanted.includes(word)).length;
    return distance(name.toLowerCase(), icon.toLowerCase()) - shared * 6;
  };
  return icons.reduce((best, icon) => (score(icon) < score(best) ? icon : best), icons[0]);
}

function fixIcons(code: string, icons: string[]) {
  const known = new Set(icons.flatMap((icon) => [icon, `${icon}Icon`, `Lucide${icon}`]));
  return code.replace(/import [{]([^}]*)[}] from ["']lucide-react["'];?/g, (statement, list: string) => {
    let changed = false;
    const names = list.split(",").map((entry) => entry.trim()).filter(Boolean).map((entry) => {
      const [name, alias] = entry.split(/ +as +/);
      if (entry.startsWith("type ") || known.has(name)) return entry;
      changed = true;
      const real = nearestIcon(name, icons);
      return real === (alias ?? name) ? real : `${real} as ${alias ?? name}`;
    });
    return changed ? `import { ${names.join(", ")} } from "lucide-react";` : statement;
  });
}

export function rewrite(code: string, icons: string[]) {
  return fixIcons(PACKAGE_FIXES.reduce((current, [pattern, fix]) => current.replace(pattern, fix), code), icons);
}
