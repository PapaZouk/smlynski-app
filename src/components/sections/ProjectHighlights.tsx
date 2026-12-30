import { projects } from "@/content/projects";
import {
  ProjectHighlightsCarousel,
  type HighlightSlide,
} from "./ProjectHighlightsCarousel";

const highlights = [
  {
    slug: "lazienka-i-wnetrza-bakowo-forsycji",
    image: "/images/projects/bakowo-forsycji/10322.webp",
    imageAlt: "Łazienka w Bąkowie z wanną i podświetlanymi wnękami",
    heading: "Doświadczenie od 2018 roku",
    description:
      "Od 2018 roku działamy w Trójmieście i okolicach, pomagając klientom w remontach i wykańczaniu wnętrz.",
    link: "/contact",
    linkLabel: "Porozmawiajmy o Twoim wnętrzu",
  },
  {
    slug: "wykonczenie-wnetrz-jagodnik",
    image: "/images/projects/jagodnik/9316.webp",
    imageAlt: "Dekoracyjna ściana i podłoga w jodełkę we wnętrzu w Jagodniku",
    heading: "Szeroki zakres prac",
    description:
      "Od ścian i sufitów po podłogi i łazienki — oferujemy prace potrzebne na różnych etapach wykańczania wnętrz.",
    link: "/offer",
    linkLabel: "Poznaj naszą ofertę",
  },
  {
    slug: "schody-gdansk-jasinskiego",
    image: "/images/projects/gdansk-jasinskiego/24671.webp",
    imageAlt: "Drewniane schody w jasnym wnętrzu w Gdańsku",
    heading: "Dbałość o detale",
    description:
      "Wykończenie krawędzi schodów i połączenie z podłogą pokazują, jak detale budują spójną całość.",
    link: "/projects/schody-gdansk-jasinskiego",
    linkLabel: "Zobacz schody w Gdańsku",
  },
  {
    slug: "lazienka-i-korytarz-jelenska-huta",
    image: "/images/projects/jelenska-huta-jarzebinowa/26103.webp",
    imageAlt: "Wnęka w strefie prysznica w Jeleńskiej Hucie",
    heading: "Praktyczne rozwiązania",
    description:
      "Wnęki w strefie prysznica tworzą miejsce na kosmetyki, łącząc codzienną wygodę z estetyką wnętrza.",
    link: "/projects/lazienka-i-korytarz-jelenska-huta",
    linkLabel: "Zobacz łazienkę w Jeleńskiej Hucie",
  },
];

export function ProjectHighlights() {
  const slides: HighlightSlide[] = highlights.map((highlight) => {
    const project = projects.find((entry) => entry.slug === highlight.slug);
    if (!project || !project.images.includes(highlight.image)) {
      throw new Error(`Missing project or image for highlight: ${highlight.slug}`);
    }

    return {
      ...highlight,
      project: project.title,
    };
  });

  return (
    <section
      aria-labelledby="project-highlights-heading"
      className="project-highlights relative overflow-hidden bg-ink-950 py-20 sm:py-28"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -right-32 h-80 w-80 rounded-full bg-gold-500/10 blur-3xl"
      />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold tracking-widest text-gold-400 uppercase">
            Detale robią różnicę
          </p>
          <h2
            id="project-highlights-heading"
            className="mt-4 text-3xl font-extrabold text-paper sm:text-4xl"
          >
            Co wyróżnia nasze realizacje
          </h2>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-paper/70">
            Poznaj podejście, zakres usług i rozwiązania, które pomagają tworzyć wnętrza
            dopasowane do codziennych potrzeb.
          </p>
        </div>
        <ProjectHighlightsCarousel slides={slides} />
      </div>
    </section>
  );
}
