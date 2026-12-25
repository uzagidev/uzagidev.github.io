import type { Lang } from "./content";
import entries from "./projects.json";
import { VIOLET } from "./scene/palette";
import { tie } from "./tie";

type Text = string | { vi: string; en?: string };

interface Entry {
  name: Text;
  subtitle?: Text;
  description: Text;
  tech?: string[];
  url?: string;
  images?: string[];
  color?: string;
}

const list: Entry[] = entries;

const complete = (url: string) => (/^(https?:\/\/|\/|$)/i.test(url) ? url : `https://${url}`);

export const projects = list.map(({ subtitle = "", tech = [], url = "", images = [], color, ...rest }) => ({
  ...rest,
  subtitle,
  tech,
  images,
  color: color || VIOLET,
  url: complete(url.trim()),
}));

const read = (text: Text, lang: Lang) => tie(typeof text === "string" ? text : (text[lang] ?? text.vi));

export const projectsIn = (lang: Lang) =>
  projects.map((project) => ({
    ...project,
    name: read(project.name, lang),
    subtitle: read(project.subtitle, lang),
    description: read(project.description, lang),
  }));
