import { getCollection, type CollectionEntry } from 'astro:content';
import { COUNTRIES, LOCALES, type Country, type Locale, type Topic } from './i18n';

export type Issue = CollectionEntry<'issues'>;

let cache: Promise<Issue[]> | undefined;
export function allIssues(): Promise<Issue[]> {
  return (cache ??= getCollection('issues'));
}

/** Issues available in a language, newest first. */
export async function issuesFor(locale: Locale): Promise<Issue[]> {
  return (await allIssues())
    .filter((i) => i.data.locale === locale)
    .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

/** Unique issue keys (publication dates), newest first. */
export async function issueDates(): Promise<string[]> {
  const keys = new Set((await allIssues()).map((i) => i.data.translationKey));
  return [...keys].sort().reverse();
}

/** Which languages exist for one issue. Adding <locale>.md makes it appear here automatically. */
export async function translationsOf(date: string): Promise<Locale[]> {
  const found = new Set((await allIssues()).filter((i) => i.data.translationKey === date).map((i) => i.data.locale));
  return LOCALES.filter((l) => found.has(l));
}

export async function getIssue(date: string, locale: Locale): Promise<Issue | undefined> {
  return (await allIssues()).find((i) => i.data.translationKey === date && i.data.locale === locale);
}

export async function issuesByTopic(locale: Locale, topic: Topic): Promise<Issue[]> {
  return (await issuesFor(locale)).filter((i) => i.data.topics.includes(topic));
}

export type IssueItem = Issue['data']['items'][number];

/** Countries of one news item. Items without their own country tags (issues n.º 1–2) inherit the issue's countries. */
export function itemCountries(issue: Issue, item: IssueItem): readonly string[] {
  return item.countries && item.countries.length > 0 ? item.countries : issue.data.countries;
}

/** Countries that have at least one news item in any issue (any language), in the canonical display order. */
export async function countriesWithPages(): Promise<Country[]> {
  const found = new Set<string>();
  for (const issue of await allIssues()) for (const item of issue.data.items) for (const c of itemCountries(issue, item)) found.add(c);
  return COUNTRIES.filter((c) => found.has(c));
}

export interface CountryNews {
  issue: Issue;
  item: IssueItem;
  /** 1-based position of the item within its issue (used for the anchor on the issue page). */
  n: number;
}

/** News items about a country in one language, grouped by issue (newest issue first, items in issue order). */
export async function newsByCountry(locale: Locale, country: Country): Promise<{ issue: Issue; items: CountryNews[] }[]> {
  const groups: { issue: Issue; items: CountryNews[] }[] = [];
  for (const issue of await issuesFor(locale)) {
    const items = issue.data.items
      .map((item, i) => ({ issue, item, n: i + 1 }))
      .filter(({ item }) => itemCountries(issue, item).includes(country));
    if (items.length > 0) groups.push({ issue, items });
  }
  return groups;
}
