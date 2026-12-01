import { getCollection, type CollectionEntry } from 'astro:content';
import { LOCALES, type Locale, type Topic } from './i18n';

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

export async function issuesByCountry(locale: Locale, country: string): Promise<Issue[]> {
  return (await issuesFor(locale)).filter((i) => (i.data.countries as string[]).includes(country));
}
