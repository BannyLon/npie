// Polish. Same shape as `en` (see `Messages`). `{name}` placeholders survive translation.
import type { Messages } from "./en";

export const pl: Messages = {
  layout: {
    defaultTitle: "Npie",
    defaultDescription: "Npie. Otwartoźródłowa płaszczyzna sterowania dla agentów kodujących.",
    socialImageAlt:
      "Npie: otwartoźródłowa płaszczyzna sterowania dla agentów kodujących, z Claude Code, Codex, OpenCode, Grok Build, Muse Code i Antigravity.",
    homeLabel: "Strona główna Npie",
    docs: "Dokumentacja",
    download: "Pobierz",
    starsLabel: "Oznacz Npie gwiazdką na GitHubie, {stars} gwiazdek",
    githubStars: "{stars} gwiazdek na GitHubie",
    starOnGithub: "Oznacz gwiazdką na GitHubie",
    language: "Język",
    mitLicensed: "Licencja MIT",
    terms: "Warunki",
    privacy: "Prywatność",
    security: "Bezpieczeństwo",
  },
  home: {
    title: "Npie | Otwartoźródłowa płaszczyzna sterowania dla agentów kodujących",
    description: "Npie. Otwartoźródłowa płaszczyzna sterowania dla agentów kodujących.",
    heroTitle: ["Otwartoźródłowa", "płaszczyzna sterowania", "dla agentów kodujących."],
    heroSub:
      "Orkiestruj Claude Code, Codex, Antigravity, OpenCode, Grok Build i Muse Code z jednego miejsca. Używaj własnej subskrypcji. Sforkuj całość.",
    downloadForMac: "Pobierz na macOS",
    downloadForWindows: "Pobierz na Windows",
    downloadForLinux: "Pobierz na Linuksa",
    sourceLink: "Ukradnij nasz kod (legalnie)",
    mobileSourceNote: "Mobile: zbuduj ze źródeł",
    buildFromSource: "Zbuduj ze źródeł",
    screenshotAlt: "Npie uruchamiający subagenty Claude, Codex, Muse i Gemini w jednym wątku",
    endorsementsTitle: "Tolerowany przez ponad {users} programistów",
    endorsementsSub: "Niektórzy nawet tweetowali o tym.",
    endorsementsLabel: "Opinie programistów",
    readPost: "Przeczytaj post {handle} na X",
    harnessTitle: "Przynieś własną subskrypcję",
    harnessBody:
      "Npie nie odsprzedaje tokenów. Podłącz Claude Code, Codex, Antigravity, OpenCode, Grok Build lub Muse Code z danymi uwierzytelniającymi, które już masz. My nimi orkiestrujemy, a Ty zachowujesz swój plan.",
    googleSignIn: "Logowanie Google",
    harnessPoints: [
      "Bez odsprzedaży kluczy. Bez limitów.",
      "Zmieniaj modele w trakcie wątku.",
      "Kolejne harnessy wypuszczamy co tydzień.",
    ],
    gitVisualLabel:
      "Ilustracja przepływu Git w Npie: przegląd diffa, commit i push zmian oraz otwarcie pull requesta.",
    prReady: "Gotowy",
    prCommits: "3 commity",
    viewDiff: "Zobacz diff",
    openPullRequest: "Otwórz pull request",
    commitPush: "Commit i push",
    gitTitle: "Jeden przycisk: commit, push i PR.",
    gitBody:
      "Każdy wątek agenta pisze na własnej gałęzi. Gdy wszystko wygląda dobrze, jeden przycisk otwiera PR na GitHubie z wygenerowanym tytułem, opisem i listą zmian. Bez tańczenia w terminalu.",
    gitPoints: [
      "Automatycznie generowane tytuły i opisy PR",
      "Przegląd diffa przed pushem",
      "Draft PR, stack PR, amend PR",
      "Działa z Twoim istniejącym logowaniem do GitHuba",
    ],
    openTitle: "Nie podoba Ci się coś? Sforkuj to.",
    openPoints: [
      { lead: "Zmień interfejs.", rest: "Przystosuj każdy ekran do własnego gustu." },
      { lead: "Dodaj agenta.", rest: "Podłącz własne narzędzia, modele i przepływy." },
      {
        lead: "Wydaj własną wersję.",
        rest: "Hostuj samodzielnie albo dystrybuuj jako swój produkt.",
      },
    ],
    stars: "{stars} gwiazdek",
    forkOnGithub: "Forkuj na GitHubie",
    browseSource: "Przeglądaj kod źródłowy",
    ctaTitle: "Twoi agenci zasługują na coś lepszego niż terminal.",
    ctaSub:
      "Npie jest darmowy, open source i szybki. Zainstaluj go, podłącz harness, za który już płacisz, i pozwól agentom zabrać się do pracy.",
    otherPlatforms: "Inne platformy",
  },
  download: {
    title: "Pobierz Npie na macOS, Windows i Linux | Npie",
    description:
      "Pobierz Npie na macOS, Windows i Linux lub zbuduj Npie ze źródeł. Npie jest hostowane samodzielnie i objęte licencją MIT.",
    breadcrumb: "Pobierz",
    heading: "Pobierz Npie",
    channelLabel: "Kanał wydań",
    stable: "Stabilna",
    nightly: "Nightly",
    intelNote: "Masz Maca z Intelem? {link}.",
    intelLink: "Pobierz wersję x64",
    armNote: "Masz ARM? Pobierz arm64: {deb} lub {appimage}.",
    terminal: "Terminal",
    fromSource: "Zbuduj ze źródeł",
    sourceNote:
      "Ten fork nie publikuje aplikacji w App Store ani Google Play. Sklonuj repozytorium i zbuduj aplikację samodzielnie.",
    tryOnce: "Albo wypróbuj raz bez instalowania:",
    allBuilds: "Wszystkie wersje znajdziesz na: {link}",
    releasesPage: "stronie wydań na GitHubie",
    builtAgo: "Zbudowano {age}",
    releasesFallback: "Wydania",
  },
};
