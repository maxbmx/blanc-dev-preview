# Blanc AI Native — repo demo (DaisyUI + Radix)

> **NIEPRODUKCYJNE.** To jest prywatny, lokalny prototyp G1/G2 projektu Blanc AI Native.
> Nie jest to kod produkcyjny, nie jest wdrażany, nie zawiera realnych danych ani sekretów
> i nie jest podłączony do repo Blanc ani do `second-brain`. Zgodnie z IP-08 / SECURITY.md:
> brak płatnych usług, brak produkcyjnych danych, wyłącznie lokalnie / w izolacji.
> Nie zakładaj tu CI, hostingu ani zdalnego repozytorium.

Źródło kodu: scratch-prototyp Pixela (`ac0e38a8-…`), wariant **DaisyUI + Radix Primitives**.
Wariant Web Awesome Core został świadomie pominięty (przegrał porównanie, decyzja DS-08).

## Co tu jest

- `src/pages/index.astro`, `src/layouts/Page.astro` — strona demonstracyjna (hero, oferta, nawigacja, przełącznik motywu Blanc / Northfield przez `?theme=`).
- `src/components/RadixDialog.tsx` — jedyna interaktywna wyspa React: dialog Radix Primitives.
- `src/styles/global.css` — tokeny kolorów motywów i klasy DaisyUI (Tailwind 4).
- `tests/prototype.spec.mjs` — Playwright: zrzuty na 320/375/768/1440 px, oba motywy, otwarcie i zamknięcie dialogu (Escape, powrót fokusu), **asercja: 0 naruszeń axe**.
- `scripts/verify.mjs` — skrypt weryfikacyjny (zamiast CI): lint → build → testy.
- `docs/verify-log.txt` — zapisany log ostatniego przebiegu `npm run verify`.

Nie zawiera nowych komponentów ani kontraktów DS-04 — to tylko infrastruktura pod przyszłą implementację Button + Dialog.

## Uruchomienie

Wymagane: Node.js ≥ 20 (testowane na Node 26.13.1), npm 11.

```sh
npm ci                # instalacja z przypiętego package-lock.json
npm run verify        # lint + build + testy; kod wyjścia 0 = PASS
npm run dev           # podgląd lokalny na http://127.0.0.1:4321
```

Pierwsze uruchomienie testów wymaga przeglądarki Playwright: `npx playwright install chromium`.

## Wersje

Zależności są przypięte dokładnie (`--save-exact`) i zapisane w `package-lock.json`:
astro 5.18.2, @astrojs/react 4.4.2, daisyui 5.8.3, @radix-ui/react-dialog 1.3.1,
react / react-dom 19.3.1, tailwindcss 4.3.5, @tailwindcss/postcss 4.3.5, @playwright/test 1.65.2,
axe-playwright 2.2.2, @astrojs/check 0.9.12, typescript 5.9.3.

Uwaga: raport prototypu podawał Radix 1.1.15, a w drzewie zależności prototypu było zainstalowane 1.3.1. Tu przypięto 1.3.1 (to, co faktycznie działało w pomiarach).

## Znane ograniczenia i otwarte ryzyka

- **`npm audit`: 5 podatności** (1 low, 3 high, 1 critical). Dotyczą `astro` (critical, zakres obejmuje 5.18.2), `sharp`, `zod`, `zod-to-ts`, `esbuild`. Poprawka wymaga zmiany głównej wersji Astro (`npm audit fix --force`) — **celowo nie zastosowano**, bo to zmiana łamiąca. Do decyzji Ady przed jakimkolwiek przeniesieniem kodu do repo Blanc. Repo nie jest wystawiane na zewnątrz.
- **Zaakceptowane ryzyko (krytyczna podatność w `astro` ≤ 5.18.2):** dla tego prywatnego, nieprodukcyjnego prototypu G1/G2 (bez zdalnego repo, CI i danych produkcyjnych) ryzyko jest świadomie zaakceptowane; warunek: podatność MUSI zostać usunięta (upgrade major Astro) przed jakimkolwiek przeniesieniem kodu do produkcyjnego repo Blanc.
- Testy axe pokrywają tylko część reguł WCAG; nie zastępują audytu ręcznego (DS-06).
- Brak SSR/hydration na realnym scaffoldzie Blanc i brak integracji z jego konfiguracją Tailwind.
- Brak lintera ESLint — „lint” to `astro check` (typy i diagnostyka plików Astro).
- Brak zdalnego repo i brak commitów z poziomu tego zadania (repo zainicjowane lokalnie).

## Lighthouse (NFR-02)

Mediana z 3 przebiegów na motyw (Lighthouse 12.8.2, profil domyślny mobile, Chromium z Playwright, czysty `npm run build` → `dist`, serwowany lokalnie statycznie). Pomiar lokalny, nie z sieci produkcyjnej. Pomiar wykonany po ostatniej zmianie plików w `src/` (`global.css`, 00:22) i po `npm run verify` z PASS.

| Motyw | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS | Speed Index |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Blanc (`/`) | 95 | 100 | 96 | 90 | 1,80 s | 2,70 s | 0 ms | 0 | 1,80 s |
| Northfield (`/?theme=northfield`) | 95 | 100 | 96 | 90 | 1,80 s | 2,70 s | 0 ms | 0 | 1,80 s |

Rozrzut przebiegów: Blanc performance 95/95/95; Northfield performance 96/95/95.

Zmiana względem wcześniejszego pomiaru (build z 00:14, przed zmianami w `Page.astro`, testach i `global.css`): Performance spadło z 96 do 95 w obu motywach, FCP i LCP wzrosły o ok. 0,15 s (Blanc FCP 1,65 → 1,80 s, LCP 2,55 → 2,70 s; Northfield FCP 1,80 s bez zmiany, LCP 2,55 → 2,70 s). Accessibility, Best Practices, SEO, TBT i CLS bez zmian. Tabela powyżej zastępuje poprzednią.

Wyniki surowe: `lighthouse-tool/out2/*.json` w folderze roboczym zadania, poza repo.
