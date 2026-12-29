/**
 * Single source of truth for campus-specific config.
 *
 * A fork changes this file (and the data — see /wiki/fork-for-your-campus).
 * Run `bun run fork:check` after editing to catch stray UPLB strings elsewhere.
 *
 * Values are plain literals so astro.config.mjs can import this module at
 * config-eval time (no process.env reads at module top level).
 */

export const campusSite = {
  // Placeholder until the site has its own domain.
  url: "https://upv-room-tba.vercel.app",
  name: "Room TBA",
  ogSiteName: "Room TBA UPV",
  ogLocale: "en_PH",
  title: "Room TBA | UPV campus map and room finder",
  description:
    "Find rooms and buildings on a map of the UP Visayas Miagao campus. Student-run and independent.",
  ogImageAlt: "Room TBA campus map for UP Visayas",
} as const;

/** Names used in page titles, legal pages and share text. */
export const campusIdentity = {
  shortName: "UPV",
  fullName: "University of the Philippines Visayas",
  /** Town and province, for addresses and map searches. */
  locality: "Miagao",
  region: "Iloilo",
  /** Who runs this site: data credit and the contributor license. */
  maintainer: "Room TBA UPV",
  /** Badge on share cards. */
  badge: "Student-run",
  /** Example in the search box. */
  searchExample: "College of Arts and Sciences",
} as const;

export const campusMap: {
  maxBounds: [[number, number], [number, number]];
  /** How far the map may pan. Omit to allow about 1° around maxBounds. */
  regionBounds?: [[number, number], [number, number]];
  /** Area a category chip frames. Omit to use maxBounds. */
  coreBounds?: [[number, number], [number, number]];
  defaultCamera: {
    center: [number, number];
    zoom: number;
    pitch: number;
    bearing: number;
  };
} = {
  /** [lng, lat] — west/south corner, then east/north corner. */
  maxBounds: [
    // Miagao campus and town.
    [122.2, 10.625],
    [122.245, 10.67],
  ],
  /** Default camera: center [lng, lat], zoom, pitch (0 = top-down, 60 = tilted 3D), bearing. */
  defaultCamera: {
    center: [122.229, 10.6425],
    zoom: 15.5,
    pitch: 0,
    bearing: 0,
  },
};

export const campusTerrain: {
  enabled: boolean;
  demTilesUrl: string;
  maxBounds: [[number, number], [number, number]];
  camera: {
    center: [number, number];
    zoom: number;
    pitch: number;
    bearing: number;
  };
} = {
  /** 3D terrain (raster-dem + hillshade). false = flat map, no terrain controls. */
  enabled: false,
  /** TileJSON for the elevation source; __MAPTILER_KEY__ is replaced with PUBLIC_MAPTILER_KEY at runtime. */
  demTilesUrl:
    "https://api.maptiler.com/tiles/terrain-rgb-v2/tiles.json?key=__MAPTILER_KEY__",
  /** [lng, lat] corners the terrain view may cover. */
  maxBounds: [
    [122.2, 10.625],
    [122.245, 10.67],
  ],
  /** Camera the map flies to when terrain mode turns on. */
  camera: { center: [122.229, 10.6425], zoom: 13, pitch: 68, bearing: 0 },
};

export const campusTransit: {
  enabled: boolean;
  label: string;
  routeDataModule: string;
} = {
  /** Campus transit overlay: map layer, sidebar browse tab, /transit/ links, sitemap entries. */
  enabled: false,
  /** Menu / browse-tab label; title case and singular copy are derived from it. */
  label: "Jeepney routes",
  /** Bundled route/stop data a fork replaces (runtime rows come from the transit tables). */
  routeDataModule: "src/constants/jeepney-routes.ts",
};

/** Parts of the app built on UPLB content. Turn one on after replacing its content. */
export const campusFeatures: {
  classes: boolean;
  wiki: boolean;
  sponsorship: boolean;
  trail: boolean;
  externalCampuses: boolean;
  localContent: boolean;
} = {
  /** Class search, room schedules, Planner, Today and Final exams. Needs class
   * data. Off: vercel.json also redirects those pages home. */
  classes: false,
  /** Links to the /wiki guides. Off: vercel.json also redirects them home. */
  wiki: false,
  /** Donate and Sponsors links. Off: vercel.json also redirects them home. */
  sponsorship: false,
  /** Mount Makiling hiking trails. */
  trail: false,
  /** Neighbouring campuses on the map (UPOU, IRRI). */
  externalCampuses: false,
  /** Hotlines, dorm curfew, photos, building outlines and academic calendars
   * collected for UPLB. */
  localContent: false,
};

/** Reference points inside campus bounds for the E2E suite (seeded by scripts/e2e-reset-db.ts). */
export const campusTestFixtures = {
  buildingLat: 10.6425,
  buildingLon: 122.229,
  dormLat: 10.643,
  dormLon: 122.2298,
} as const;

/** Leave a link blank to hide it everywhere, except githubUrl: the privacy and
 * terms pages need it as their contact link. */
export const campusCommunity = {
  orgUrl: "",
  gradesimUrl: "",
  githubUrl: "https://github.com/andrianllmm/upv-room-tba",
  discordUrl: "",
  facebookUrl: "",
  instagramUrl: "",
  osaOrganizationsUrl: "",
  /** Messenger group chat invites (targets for redirect workers). */
  messengerContributeTarget: "",
  messengerMaintainTarget: "",
};
