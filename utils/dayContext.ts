import { DailyNotebook } from "@/types/notebook";

export function getPeopleFromDay(notebook: DailyNotebook): string[] {
  const people = new Set<string>();

  notebook.social.forEach((s) => {
    if (s.title) {
      s.title.split(/[,;&]/).forEach((name) => {
        const trimmed = name.trim();
        if (trimmed) people.add(trimmed);
      });
    }
  });

  notebook.multimedia.forEach((m) => {
    if (m.withWho) {
      m.withWho.split(/[,;&]/).forEach((name) => {
        const trimmed = name.trim();
        if (trimmed) people.add(trimmed);
      });
    }
  });

  notebook.timeline.forEach((t) => {
    if (t.category === "social" && t.title) {
      t.title.split(/[,;&]/).forEach((name) => {
        const trimmed = name.trim();
        if (trimmed) people.add(trimmed);
      });
    }
    if (t.category === "food" && t.mealData?.withWho) {
      t.mealData.withWho.split(/[,;&]/).forEach((name) => {
        const trimmed = name.trim();
        if (trimmed) people.add(trimmed);
      });
    }
  });

  console.log("[dayContext] People from day:", Array.from(people));
  return Array.from(people);
}

export function getLocationsFromDay(notebook: DailyNotebook): string[] {
  const locations = new Set<string>();

  notebook.social.forEach((s) => {
    if (s.location) {
      const trimmed = s.location.trim();
      if (trimmed) locations.add(trimmed);
    }
  });

  notebook.multimedia.forEach((m) => {
    if (m.where) {
      const trimmed = m.where.trim();
      if (trimmed) locations.add(trimmed);
    }
  });

  notebook.timeline.forEach((t) => {
    if (t.category === "local" && t.title) {
      const trimmed = t.title.trim();
      if (trimmed) locations.add(trimmed);
    }
    if (t.category === "food" && t.mealData?.location) {
      const trimmed = t.mealData.location.trim();
      if (trimmed) locations.add(trimmed);
    }
  });

  console.log("[dayContext] Locations from day:", Array.from(locations));
  return Array.from(locations);
}
