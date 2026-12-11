// Common places offered as suggestions. Passengers may still type any address or landmark.
export const developmentLocations = ["Villupuram", "Pondicherry", "Pondicherry Airport", "Chennai", "Chennai Airport", "Trichy", "Madurai", "Bangalore"] as const;
export type KnownPlace = (typeof developmentLocations)[number];

/** Alternative spellings customers commonly type, mapped to a known place. */
export const placeAliases: Record<string, KnownPlace> = {
  villupuram: "Villupuram", viluppuram: "Villupuram",
  pondicherry: "Pondicherry", puducherry: "Pondicherry", pondy: "Pondicherry",
  "pondicherry airport": "Pondicherry Airport", "puducherry airport": "Pondicherry Airport",
  chennai: "Chennai", madras: "Chennai",
  "chennai airport": "Chennai Airport", "chennai international airport": "Chennai Airport", "maa airport": "Chennai Airport", meenambakkam: "Chennai Airport",
  trichy: "Trichy", tiruchirappalli: "Trichy", tiruchi: "Trichy",
  madurai: "Madurai",
  bangalore: "Bangalore", bengaluru: "Bangalore",
};

/**
 * Approximate one-way road distances in kilometres between known places.
 * Used only for the on-screen fare estimate; the operator confirms the final km.
 * Verify these against the operator's own trip records before relying on them.
 */
export const routeDistancesKm: [KnownPlace, KnownPlace, number][] = [
  ["Villupuram", "Pondicherry", 40],
  ["Villupuram", "Pondicherry Airport", 38],
  ["Villupuram", "Chennai", 160],
  ["Villupuram", "Chennai Airport", 140],
  ["Villupuram", "Trichy", 165],
  ["Villupuram", "Madurai", 300],
  ["Villupuram", "Bangalore", 265],
];
