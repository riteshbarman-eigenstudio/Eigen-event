export const categories = {
  conference: "Conference",
  workshop: "Workshop",
  meetup: "Meetup",
  webinar: "Webinar",
  festival: "Festival",
  exhibition: "Exhibition",
  other: "Other",
} as const;

export const languages = {
  en: "English",
  hi: "Hindi",
  bn: "Bengali",
  kn: "Kannada",
  ml: "Malayalam",
  mr: "Marathi",
  ta: "Tamil",
  te: "Telugu",
} as const;

export const formats = { "in-person": "In-person", virtual: "Virtual", hybrid: "Hybrid" } as const;

export const visibilities = {
  public: "Public, anyone can find it",
  unlisted: "Unlisted, link only",
  private: "Private, your organization only",
} as const;

export const toOptions = (map: Record<string, string>) => Object.entries(map).map(([value, label]) => ({ value, label }));
