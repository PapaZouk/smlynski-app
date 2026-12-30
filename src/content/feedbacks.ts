import type { Feedback } from "@/lib/types";

/**
 * Opinie klientów.
 *
 * Jak dodać opinię: skopiuj wpis poniżej i uzupełnij pola.
 * `id` musi być unikalne (np. "opinia-1", "opinia-2", ...).
 *
 * Wpisy oznaczone komentarzem `PRZYKŁAD` to tymczasowe dane — zastąp je
 * prawdziwymi opiniami z smlynski-api.
 */

export const feedbacks: Feedback[] = [
  // PRZYKŁAD — zastąp prawdziwymi danymi.
  {
    id: "opinia-1",
    message:
      "Bardzo solidna ekipa. Łazienka wykończona terminowo i z dbałością o szczegóły. Polecam!",
  },
  // PRZYKŁAD — zastąp prawdziwymi danymi.
  {
    id: "opinia-2",
    message:
      "Współpraca przy malowaniu całego piętra biurowca przebiegła sprawnie, czysto i bez opóźnień.",
  },
  // PRZYKŁAD — zastąp prawdziwymi danymi.
  {
    id: "opinia-3",
    message:
      "Szpachlowanie agregatem wyszło idealnie gładko. Różnica w czasie prac versus tradycyjna metoda jest ogromna.",
  },
  // PRZYKŁAD — zastąp prawdziwymi danymi.
  {
    id: "opinia-4",
    message:
      "Panele ułożone w dwa dni, wraz z listwami. Wszystko dokładnie tak, jak się umawialiśmy.",
  },
];
