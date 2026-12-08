import es from '../i18n/es.json';
import ru from '../i18n/ru.json';
import en from '../i18n/en.json';
import pt from '../i18n/pt.json';

export const LOCALES = ['es', 'ru', 'en', 'pt'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'es';
export const TOPICS = ['construccion', 'energia', 'politica'] as const;
export type Topic = (typeof TOPICS)[number];
/** Countries with a live archive page. Other countries are shown as reserved chips. */
export const LIVE_COUNTRIES = ['paraguay'] as const;
export const RESERVED_COUNTRIES = ['brasil', 'argentina', 'chile', 'mexico', 'uruguay', 'colombia'] as const;

const ui = { es, ru, en, pt };
export type UI = typeof es;

export function t(locale: Locale): UI {
  return ui[locale] as UI;
}

export function isLocale(x: string): x is Locale {
  return (LOCALES as readonly string[]).includes(x);
}

/** Absolute (base-aware) path for a page. `path` has no leading slash and ends with "/" (or is empty). */
export function href(locale: Locale, path = ''): string {
  const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
  return `${base}${locale}/${path}`;
}

/** Base-aware path for a root-level asset/page ("favicon.svg"). */
export function rootHref(path = ''): string {
  return import.meta.env.BASE_URL.replace(/\/?$/, '/') + path;
}

export function absoluteUrl(pathname: string, site: URL | undefined): string {
  return new URL(pathname, site ?? 'https://stasmakarov.github.io').toString();
}

export function formatDate(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(date);
}

export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** "2 issues" / "2 выпуска": picks the right plural form for the language. */
export function countLabel(n: number, locale: Locale): string {
  const form = new Intl.PluralRules(locale).select(n); // one | few | many | other
  const words = t(locale).section as Record<string, string>;
  return `${n} ${words[`count_${form}`] ?? words.count_other}`;
}
