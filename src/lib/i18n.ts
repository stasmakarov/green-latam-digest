import es from '../i18n/es.json';
import ru from '../i18n/ru.json';
import en from '../i18n/en.json';
import pt from '../i18n/pt.json';

export const LOCALES = ['es', 'ru', 'en', 'pt'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'es';
export const TOPICS = ['construccion', 'energia', 'politica'] as const;
export type Topic = (typeof TOPICS)[number];
/** All countries shown in the country strip, in display order. Which of them get an archive page is
 * computed from the content (see countriesWithPages in lib/issues.ts); the rest stay reserved chips. */
export const COUNTRIES = ['paraguay', 'brasil', 'argentina', 'chile', 'mexico', 'uruguay', 'colombia'] as const;
export type Country = (typeof COUNTRIES)[number];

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

function plural(n: number, locale: Locale, words: Record<string, string>, prefix: string): string {
  const form = new Intl.PluralRules(locale).select(n); // one | few | many | other
  return `${n} ${words[`${prefix}${form}`] ?? words[`${prefix}other`]}`;
}

/** "2 issues" / "2 выпуска": picks the right plural form for the language. */
export function countLabel(n: number, locale: Locale): string {
  return plural(n, locale, t(locale).section as Record<string, string>, 'count_');
}

/** "2 news items" / "2 новости" (country pages list individual news items). */
export function newsCountLabel(n: number, locale: Locale): string {
  return plural(n, locale, t(locale).countryPage as unknown as Record<string, string>, 'news_');
}

/** Fills "{country}" in a template with the localized country name. */
export function fillCountry(template: string, country: Country, locale: Locale): string {
  return template.replaceAll('{country}', t(locale).countries[country]);
}
