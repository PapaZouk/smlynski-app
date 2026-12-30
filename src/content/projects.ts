import type { Project } from "@/lib/types";

/**
 * Lista realizacji (projektów).
 *
 * Jak dodać nowy projekt:
 * 1. Skopiuj jeden z wpisów poniżej i uzupełnij dane.
 * 2. `slug` musi być unikalny i w formacie kebab-case — posłuży jako adres
 *    strony (/projects/{slug}).
 * 3. Zdjęcia włóż do `public/images/projects/{slug}/` i wpisz ścieżkę
 *    np. "/images/projects/remont-lazienki-gdansk/1.webp".
 *    Pusta tablica = placeholder (docs/adr/0005-media-placeholders.md).
 * 4. Podaj `completedAt` dla znanej daty zakończenia, `estimatedAt` dla
 *    orientacyjnego miesiąca (RRRR-MM) lub `photographedAt` dla daty zdjęcia.
 *    Wszystkie daty można pominąć.
 *
 * Wpisy poniżej pochodzą z smlynski-api (eksport `projects.json`) — nowsze
 * realizacje dodawane są ręcznie.
 */

export const projects: Project[] = [
  {
    slug: "lazienka-i-wnetrza-bakowo-forsycji",
    title: "Łazienka i wnętrza w Bąkowie",
    summary:
      "Łazienka w odcieniach szarości oraz jasne wnętrza z dekoracyjnymi liniami na sufitach przy ul. Forsycji w Bąkowie.",
    location: "Bąkowo, ul. Forsycji",
    photographedAt: "2025-09-04",
    details: [
      "Realizacja w Bąkowie łączy elegancką łazienkę z jasnymi wnętrzami o nowoczesnym charakterze.",
      "W łazience szare powierzchnie o kamiennym wzorze łączą się z białą wanną, przeszkloną strefą prysznica i ciemnymi detalami. Podświetlane wnęki wprowadzają ciepły akcent.",
      "Jasne ściany i geometryczne linie na sufitach podkreślają przestronny, minimalistyczny styl pomieszczeń.",
    ],
    images: [
      "/images/projects/bakowo-forsycji/10322.webp",
      "/images/projects/bakowo-forsycji/10321.webp",
      "/images/projects/bakowo-forsycji/10235.webp",
      "/images/projects/bakowo-forsycji/10236.webp",
      "/images/projects/bakowo-forsycji/10240.webp",
      "/images/projects/bakowo-forsycji/10241.webp",
      "/images/projects/bakowo-forsycji/10242.webp",
    ],
    relatedOffer: "remonty-wnetrz-mieszkan-i-domow",
  },
  {
    slug: "schody-gdansk-jasinskiego",
    title: "Schody w Gdańsku przy ul. Jasińskiego",
    summary:
      "Wykończenie schodów w ciepłym odcieniu drewna, zestawione z jasnymi ścianami i podłogą.",
    location: "Gdańsk, ul. Jasińskiego 13",
    estimatedAt: "2026-10",
    details: [
      "Schody przy ul. Jasińskiego w Gdańsku łączą ciepły odcień drewna z jasnym, nowoczesnym wnętrzem.",
      "Stopnie w ciepłym odcieniu drewna kontrastują z jasnymi ścianami. Zabiegowy układ stopni dopasowuje bieg schodów do przestrzeni klatki schodowej.",
      "Wykończenie krawędzi i połączenie schodów z podłogą na piętrze tworzą spójną, elegancką całość.",
    ],
    images: [
      "/images/projects/gdansk-jasinskiego/24671.webp",
      "/images/projects/gdansk-jasinskiego/24659.webp",
      "/images/projects/gdansk-jasinskiego/24660.webp",
      "/images/projects/gdansk-jasinskiego/24661.webp",
      "/images/projects/gdansk-jasinskiego/24662.webp",
      "/images/projects/gdansk-jasinskiego/24673.webp",
      "/images/projects/gdansk-jasinskiego/24677.webp",
    ],
  },
  {
    slug: "lazienka-i-korytarz-jelenska-huta",
    title: "Łazienka i korytarz w Jeleńskiej Hucie",
    summary:
      "Jasna strefa prysznica z wnękami oraz korytarz z geometrycznym oświetleniem przy ul. Jarzębinowej.",
    location: "Jeleńska Huta, ul. Jarzębinowa 30",
    photographedAt: "2026-12-04",
    details: [
      "Realizacja w Jeleńskiej Hucie łączy stonowaną elegancję strefy prysznica z wyrazistym oświetleniem korytarza.",
      "W prysznicu jasne powierzchnie o kamiennym wzorze uzupełniają wnęki na kosmetyki oraz armatura w ciepłym metalicznym odcieniu.",
      "W korytarzu świetlne linie na ścianach i suficie tworzą geometryczny układ, a podłoga ułożona we wzór jodełki ociepla przestrzeń.",
    ],
    images: [
      "/images/projects/jelenska-huta-jarzebinowa/26102.webp",
      "/images/projects/jelenska-huta-jarzebinowa/26104.webp",
      "/images/projects/jelenska-huta-jarzebinowa/26103.webp",
      "/images/projects/jelenska-huta-jarzebinowa/26099.webp",
      "/images/projects/jelenska-huta-jarzebinowa/26283.webp",
    ],
    relatedOffer: "remonty-wnetrz-mieszkan-i-domow",
  },
  {
    slug: "wykonczenie-wnetrz-jagodnik",
    title: "Wykończenie wnętrz w Jagodniku",
    summary:
      "Jasne wnętrza w Jagodniku z podłogą w jodełkę, dekoracyjnymi ścianami i przestrzenią wokół kominka.",
    location: "Jagodnik",
    photographedAt: "2025-06-16",
    details: [
      "Wnętrza w Jagodniku łączą jasną kolorystykę z dekoracyjnymi detalami i przytulnym charakterem.",
      "W jasnej przestrzeni dziennej uwagę zwracają podłoga w jodełkę, duże przeszklenie i zabudowa wokół kominka.",
      "Dekoracyjne wzory na ścianach oraz ciemny akcent wokół jednego z okien nadają poszczególnym pomieszczeniom odmienny charakter.",
    ],
    images: [
      "/images/projects/jagodnik/9299.webp",
      "/images/projects/jagodnik/9303.webp",
      "/images/projects/jagodnik/9316.webp",
      "/images/projects/jagodnik/9317.webp",
      "/images/projects/jagodnik/9304.webp",
      "/images/projects/jagodnik/9305.webp",
    ],
    relatedOffer: "remonty-wnetrz-mieszkan-i-domow",
  },
  {
    slug: "wykonczenie-wnetrza-mieszkania",
    title: "Wykończenie wnętrza mieszkania",
    summary:
      "Stylowe wnętrze z podłogą w jodełkę, eleganckimi sztukateriami i jasnym wykończeniem dla nowoczesnej estetyki.",
    location: "Trójmiasto",
    completedAt: "2024-06-11",
    details: [
      "Nowoczesna aranżacja wnętrza: przedstawiamy efekt starannie zrealizowanego projektu wnętrza, który łączy elegancję z funkcjonalnością.",
      "Podłoga: luksusowe panele ułożone w klasyczną jodełkę, dodające wnętrzu ponadczasowego charakteru.",
      "Ściany: subtelne sztukaterie i jasne kolory, które powiększają optycznie przestrzeń.",
      "Listwy sufitowe: eleganckie detale wykończeniowe nadające wnętrzu ekskluzywny wygląd.",
      "Oświetlenie: duże okno wpuszczające naturalne światło, podkreślające wyjątkową strukturę materiałów.",
      "Przestrzeń: funkcjonalny układ pomieszczeń zapewniający komfort i estetykę na najwyższym poziomie.",
      "Efekt końcowy: harmonia jasnych barw, starannie dobranych detali i wysokiej jakości materiałów tworzy wnętrze pełne stylu i klasy.",
    ],
    images: [
      "/images/projects/wykonczenie-wnetrza-mieszkania/1.jpg",
      "/images/projects/wykonczenie-wnetrza-mieszkania/2.jpg",
    ],
    relatedOffer: "remonty-wnetrz-mieszkan-i-domow",
  },
  {
    slug: "realizacja-projektu-lazienki",
    title: "Realizacja projektu łazienki",
    summary:
      "Nowoczesna łazienka w eleganckim stylu – połączenie drewna i kamienia, podświetlane lustro, funkcjonalna umywalka i minimalistyczne rozwiązania. Komfort i estetyka w jednym!",
    location: "Trójmiasto",
    completedAt: "2024-01-23",
    details: [
      "Opis projektu łazienki: przedstawiamy efekt kompleksowego remontu łazienki, który łączy nowoczesny design z funkcjonalnością.",
      "Ściany: płytki o strukturze kamienia, nadające wnętrzu naturalny charakter.",
      "Wykończenie: panele drewniane w jodełkę nad umywalką, ocieplające przestrzeń.",
      "Lustro: okrągłe, podświetlane, zapewniające optymalne oświetlenie.",
      "Umywalka: nablatowa, osadzona na drewnianym blacie.",
      "Szafka: biała, minimalistyczna z pojemnymi szufladami.",
      "Armatura: ścienne baterie ukryte dla estetyki i łatwego czyszczenia.",
      "Prysznic: przestronna kabina prysznicowa ze szkłem, dodająca lekkości.",
      "Efekt końcowy: połączenie kamienia, drewna i nowoczesnych detali stworzyło elegancką, funkcjonalną przestrzeń, idealną do codziennego relaksu.",
    ],
    images: ["/images/projects/realizacja-projektu-lazienki/1.jpg"],
    relatedOffer: "remonty-lazienek",
  },
  {
    slug: "eleganckie-schody-w-perfekcyjnym-wydaniu",
    title: "Eleganckie schody w perfekcyjnym wydaniu",
    summary:
      "Nowoczesne schody z drewnem i czarnymi detalami, elegancka forma, lekka konstrukcja i stylowe oświetlenie.",
    location: "Trójmiasto",
    completedAt: "2024-01-20",
    details: [
      "Nowoczesne schody w eleganckim stylu: prezentujemy wyjątkową realizację schodów, które łączą naturalne drewno z nowoczesnym, minimalistycznym designem. Solidna konstrukcja i starannie dobrane materiały sprawiają, że są nie tylko funkcjonalne, ale także estetyczne.",
      "Materiał: lite drewno o ciepłej barwie, zabezpieczone olejowaniem dla podkreślenia naturalnej struktury.",
      "Detal: czarna, stalowa konstrukcja malowana proszkowo, nadająca industrialnego charakteru.",
      "Balustrada: pionowe lamele drewniane, zapewniające lekkość i stabilność.",
      "Oświetlenie: kinkiety LED podkreślające strukturę drewna i tworzące nastrojowe światło.",
      "Funkcjonalność: ergonomiczny układ stopni gwarantujący komfort użytkowania.",
      "Efekt końcowy: nowoczesne schody, które harmonijnie łączą styl i funkcjonalność, idealnie komponując się z wnętrzem.",
    ],
    images: [
      "/images/projects/eleganckie-schody-w-perfekcyjnym-wydaniu/1.jpg",
      "/images/projects/eleganckie-schody-w-perfekcyjnym-wydaniu/2.jpg",
    ],
  },
  {
    slug: "taras-ogrodowy",
    title: "Taras ogrodowy",
    summary:
      "Elegancki taras z jasnych płytek ceramicznych, harmonijnie dopasowany do stylu domu i ogrodu.",
    location: "Trójmiasto",
    completedAt: "2020-05-13",
    details: [
      "Stylowy taras – elegancja i funkcjonalność: prezentujemy wyjątkowy taras, który łączy nowoczesny design z trwałymi i estetycznymi materiałami. Jego jasna, ceramiczna powierzchnia doskonale komponuje się z drewnianą stolarką okienną oraz elewacją budynku, tworząc spójną i harmonijną przestrzeń do wypoczynku.",
      "Materiał: duże, jasne płytki ceramiczne odporne na warunki atmosferyczne.",
      "Wykończenie: stylowe, kontrastowe listwy na krawędziach dla estetycznego efektu.",
      "Schody: solidne stopnie z precyzyjnym wykończeniem.",
      "Oświetlenie: subtelne kinkiety podkreślające elegancki charakter tarasu.",
      "Efekt końcowy: nowoczesny taras, który podkreśla styl domu i stanowi idealne miejsce do relaksu w otoczeniu natury.",
    ],
    images: [
      "/images/projects/taras-ogrodowy/1.jpg",
      "/images/projects/taras-ogrodowy/2.jpg",
    ],
  },
  {
    slug: "remont-lazienki-gdynia-strzelcow",
    title: "Remont łazienki w Gdyni",
    summary:
      "Nowoczesna łazienka w Gdyni – jasne wielkoformatowe płytki, bezprogowa strefa prysznica i podwieszana zabudowa. Funkcjonalne wnętrze dopracowane w każdym detalu.",
    location: "Gdynia, ul. Strzelców 51/6",
    photographedAt: "2025-12-04",
    details: [
      "Remont łazienki w Gdyni: kompleksowa realizacja od demontażu starego wyposażenia po finalne wykończenie – układy, instalacje i estetyka w jednym projekcie.",
      "Ściany i podłoga: jasne, wielkoformatowe płytki ceramiczne ułożone z wąskimi fugami, optycznie powiększające pomieszczenie.",
      "Strefa prysznica: kabina bezprogowa z odpływem liniowym i szkłem hartowanym, wygodna w codziennym użytkowaniu i łatwa w czyszczeniu.",
      "Oświetlenie: punktowe LED-y przy lustrze oraz subtelne światło ogólne tworzące ciepły, funkcjonalny klimat.",
      "Wyposażenie: podwieszana szafka z umywalką nablatową i bateriaścienna – minimalizm w połączeniu z wygodą.",
      "Instalacje: wymiana instalacji wodno-kanalizacyjnej i elektrycznej zgodnie z obowiązującymi normami.",
      "Efekt końcowy: spójna, jasna łazienka, która pozostaje praktyczna i łatwa w utrzymaniu przez lata.",
    ],
    images: [
      "/images/projects/gdynia-strzelcow/1.jpg",
      "/images/projects/gdynia-strzelcow/2.jpg",
      "/images/projects/gdynia-strzelcow/3.jpg",
      "/images/projects/gdynia-strzelcow/4.jpg",
      "/images/projects/gdynia-strzelcow/5.jpg",
      "/images/projects/gdynia-strzelcow/6.jpg",
    ],
    relatedOffer: "remonty-lazienek",
  },
];
