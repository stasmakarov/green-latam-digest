# Green LatAm Digest

Green LatAm Digest — статический сайт-дайджест (Astro, GitHub Pages) о зелёном строительстве и зелёной энергетике в Латинской Америке, с приоритетом Парагвая. Языки: испанский (по умолчанию), русский, английский и португальский.

Green LatAm Digest es un sitio estático tipo digest (Astro, GitHub Pages) sobre construcción sostenible y energía verde en América Latina, con Paraguay como prioridad. Idiomas: español (por defecto), ruso, inglés y portugués.

Сайт: https://stasmakarov.github.io/green-latam-digest/

## Стек и структура

- Astro (статическая сборка), `site: https://stasmakarov.github.io`, `base: /green-latam-digest/`. Все внутренние ссылки строятся через `href()` из `src/lib/i18n.ts` и уважают `base`.
- URL: `/es/...`, `/ru/...`, `/en/...`, `/pt/...`; корень `/` перенаправляет на `/es/`.
  - `/{lang}/` — главная (последний выпуск + архив)
  - `/{lang}/temas/{construccion|energia|politica}/` — разделы по темам
  - `/{lang}/paises/paraguay/` — архив по стране (страны — теги)
  - `/{lang}/digest/{YYYY-MM-DD}/` — выпуск
  - `/{lang}/acerca/` — о проекте
- Переключатель ES·RU·EN·PT в шапке и подвале меняет только префикс языка и открывает ту же страницу. Если у выпуска нет перевода на выбранный язык, по тому же адресу показывается заглушка «Coming soon» / «Em breve» (страница `noindex`); добавьте файл перевода — и страница появится сама.
- `<html lang>` и `hreflang`-альтернативы выставляются автоматически только для языков, где страница реально существует.
- Тексты интерфейса: `src/i18n/{es,ru,en,pt}.json`. Цвета, шрифты, отступы: `src/styles/variables.css` (все CSS-переменные в одном файле); стили — `src/styles/global.css`.
- Коллекция `issues` (`src/content.config.ts`): один файл на выпуск и язык — `src/content/issues/<YYYY-MM-DD>/<lang>.md` + общая `cover.jpg`. Frontmatter типизирован (title, issue, pubDate, locale, translationKey, cover, countries, topics, lead, conclusion, items[]).
- `materials/` — исходные материалы (тексты выпусков, серые макеты `wireframes/`, `wireframes/notes.md`). Сайт собирается из `src/`, а не из `materials/`.
- `.github/workflows/deploy.yml` — сборка и публикация на GitHub Pages при push в `main` и вручную (`workflow_dispatch`). В настройках репозитория: Settings → Pages → Source: **GitHub Actions**.

## Запуск

```bash
npm ci
npm run dev        # http://localhost:4321/green-latam-digest/
npm run build      # сборка в dist/
npm run preview    # просмотр собранного сайта под base-путём
```

Нужен Node.js ≥ 22.23.4.

## Как добавить выпуск

1. Создайте папку `materials/digests/<YYYY-MM-DD>/` и положите туда `es.md`, `ru.md` (и по готовности `en.md`, `pt.md`) и `cover.jpg` (16:9, например 1280×720). Формат текста, как у готовых выпусков:
   - `# Green Paraguay Digest n.º N` (название не менять — оно показывается как есть);
   - строка с датой курсивом и `![cover](cover.jpg)`;
   - абзац-лид;
   - пять новостей: `▪️ Заголовок`, абзац, строка источника (`Fuente:` / `Источник:` / `Source:` / `Fonte:` + `<URL>`), между новостями пустая строка;
   - вывод «Qué significa para Paraguay: …» / «Что это значит для Парагвая: …» / «What it means for Paraguay: …» / «O que isso significa para o Paraguai: …»;
   - блок `## Fuentes` со списком ссылок.
2. При необходимости задайте страны и темы выпуска в объекте `META` в `scripts/import-issues.mjs` (по умолчанию `paraguay` + `construccion`; темы: `construccion`, `energia`, `politica`).
3. Выполните `npm run import` (или `npm run import -- <YYYY-MM-DD>`). Скрипт создаст `src/content/issues/<date>/<lang>.md` с frontmatter и скопирует обложку. Для нового источника допишите его название в функции `sourceName()` того же скрипта (иначе будет показан домен).
4. `npm run build` — проверьте, что сборка проходит; закоммитьте `materials/` и `src/content/issues/`.
5. Новый язык у уже вышедшего выпуска: добавьте `materials/digests/<date>/<lang>.md`, снова `npm run import` — страницы `/{lang}/digest/<date>/` из заглушек станут настоящими, выпуск появится в списках этого языка.

Новая страна: добавьте её в `COUNTRIES` (`src/content.config.ts`) и в `LIVE_COUNTRIES` / подписи `countries` (`src/lib/i18n.ts`, `src/i18n/*.json`). Новая тема: в `TOPICS` (оба файла) и подписи `topics` в JSON.

## Дизайн

Сейчас серый low-fi по утверждённым схемам (`materials/wireframes/`): главная — вариант 1. Визуальный дизайн (палитра, шрифты) — следующий этап; см. `materials/wireframes/notes.md`.
