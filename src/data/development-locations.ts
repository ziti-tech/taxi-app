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

/** Map coordinates for the known places, used for instant suggestions and road-distance lookups. */
export const knownPlaceCoords: Record<KnownPlace, { lat: number; lon: number }> = {
  Villupuram: { lat: 11.9401, lon: 79.4861 }, Pondicherry: { lat: 11.9416, lon: 79.8083 }, "Pondicherry Airport": { lat: 11.9682, lon: 79.812 },
  Chennai: { lat: 13.0827, lon: 80.2707 }, "Chennai Airport": { lat: 12.9941, lon: 80.1709 }, Trichy: { lat: 10.7905, lon: 78.7047 },
  Madurai: { lat: 9.9252, lon: 78.1198 }, Bangalore: { lat: 12.9716, lon: 77.5946 },
};

/**
 * One-way road distances in km from OSRM (OpenStreetMap routing), checked December 2026.
 * Shown on the homepage route cards and used as a fallback when the live distance lookup is unavailable.
 */
export const routeDistancesKm: [KnownPlace, KnownPlace, number][] = [
  ["Villupuram", "Pondicherry", 45],
  ["Villupuram", "Pondicherry Airport", 50],
  ["Villupuram", "Chennai", 165],
  ["Villupuram", "Chennai Airport", 145],
  ["Villupuram", "Trichy", 167],
  ["Villupuram", "Madurai", 292],
  ["Villupuram", "Bangalore", 277],
];
