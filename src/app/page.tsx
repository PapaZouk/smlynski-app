import { Hero } from "@/components/sections/Hero";
import { LatestProjects } from "@/components/sections/LatestProjects";
import { ProjectHighlights } from "@/components/sections/ProjectHighlights";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/",
  description:
    "Usługi remontowo-budowlane w Trójmieście: szpachlowanie agregatem, malowanie, remonty łazienek, układanie paneli i zabudowy z karton-gipsu.",
});

export default function HomePage() {
  return (
    <>
      <Hero />
      <LatestProjects />
      <ProjectHighlights />
    </>
  );
}
