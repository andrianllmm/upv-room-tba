/** The config this fork ships. Every other test runs on the upstream one. */
import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { describe, expect, test, vi } from "vitest";
import DesktopTopBar from "@ui/map-chrome/DesktopTopBar.svelte";
import AppMenu from "@ui/status-bar/AppMenu.svelte";
import FeedbackPanel from "@ui/modal/FeedbackPanel.svelte";
import ContributorsModal from "@ui/modal/ContributorsModal.svelte";
import MobileBottomNav from "@ui/map-chrome/MobileBottomNav.svelte";
import FollowPrompt from "@ui/community/FollowPrompt.svelte";
import EntityPrintableMapLink from "@ui/controls/EntityPrintableMapLink.svelte";
import RoomDisplay from "@ui/controls/RoomDisplay.svelte";
import FirstRunTips from "@ui/FirstRunTips.svelte";
import MapToolsFlyout from "@ui/MapToolsFlyout.svelte";
import DormResultHost from "@test/components/DormResultHost.svelte";
import HotlinesModal from "@ui/modal/HotlinesModal.svelte";
import LandingModal from "@ui/modal/LandingModal.svelte";
import PrivacyModal from "@ui/modal/PrivacyModal.svelte";
import StudentOrgsModal from "@ui/modal/StudentOrgsModal.svelte";
import { CONTRIBUTOR_LICENSE_GRANT } from "@constants/data-license";
import { bundledFootprint } from "@lib/building-footprints";
import { getGoogleMapsPinUrl } from "@lib/google-maps-links";
import { landmarkImages } from "@lib/landmark-images";
import type { DormData } from "@lib/types";
import { MAP_REGION_MAX_BOUNDS } from "@constants/map-terrain";
import { COMMUNITY_LINKS } from "@constants/community-links";
import { FOLLOW_PROMPT_KEY } from "@lib/social-follow";
import { mapToolsStore, queryStore, sidebarStore } from "@lib/store.svelte";
import { TrailStore } from "@lib/stores/map-stores.svelte";
import vercel from "../../vercel.json";
import type { RoomData } from "@lib/types";
import * as config from "../campus.config";
import * as upstream from "./uplb-campus.config";

vi.unmock("../campus.config");

// Components rendered without the app root still read its campus data.
vi.mock("@lib/context", async (original) => {
  const context = await original<typeof import("@lib/context")>();
  return {
    ...context,
    getAppData: () => {
      try {
        return context.getAppData();
      } catch {
        return () => ({ events: null, loaded: false });
      }
    },
  };
});

const UPSTREAM_LINK =
  /uplb\.tools|uplbtools|discord\.gg|m\.me|facebook\.com|instagram\.com/;

function upstreamLinks() {
  return [...document.querySelectorAll("a")]
    .map((link) => link.getAttribute("href") ?? "")
    .filter((href) => href === "" || UPSTREAM_LINK.test(href));
}

describe("UPV campus config", () => {
  test("has the same fields as the upstream test config", () => {
    const optional = ["regionBounds", "coreBounds"];
    const keys = (value: object) =>
      Object.keys(value).filter((key) => !optional.includes(key));
    expect(keys(config)).toEqual(keys(upstream));
    for (const [name, section] of Object.entries(upstream)) {
      expect(keys(config[name as keyof typeof config])).toEqual(keys(section));
    }
  });

  test("lets the map open and pan around Miagao", () => {
    const [lng, lat] = config.campusMap.defaultCamera.center;
    for (const [[west, south], [east, north]] of [
      config.campusMap.maxBounds,
      MAP_REGION_MAX_BOUNDS,
    ] as [[number, number], [number, number]][]) {
      expect(lng).toBeGreaterThan(west);
      expect(lng).toBeLessThan(east);
      expect(lat).toBeGreaterThan(south);
      expect(lat).toBeLessThan(north);
    }
  });

  test("vercel.json redirects exactly the pages of hidden features", () => {
    const { classes, wiki, sponsorship } = config.campusFeatures;
    const sources = vercel.redirects.map(({ source }) => source);
    for (const [enabled, paths] of [
      [classes, ["/planner", "/planner/:path*", "/today", "/final-exams"]],
      [wiki, ["/wiki", "/wiki/:path*"]],
      [sponsorship, ["/donate", "/sponsors"]],
    ] as [boolean, string[]][]) {
      for (const path of paths) expect(sources.includes(path)).toBe(!enabled);
    }
  });

  test("lists no blank community links", () => {
    expect(COMMUNITY_LINKS).toEqual([]);
  });
});

describe("UPV screens link to nothing of UPLB Tools", () => {
  test("top bar and You menu", async () => {
    render(DesktopTopBar);
    await fireEvent.click(screen.getByRole("button", { name: "You" }));
    const menu = await screen.findByRole("dialog", { name: "You" });
    expect(
      within(menu).getByRole("link", { name: "Help & FAQ" }),
    ).toBeVisible();
    expect(
      within(menu).queryByRole("link", { name: "Campus wiki" }),
    ).toBeNull();
    expect(upstreamLinks()).toEqual([]);
  });

  test.each([
    ["feedback", FeedbackPanel],
    ["contributors", ContributorsModal],
    ["app menu", AppMenu],
  ])("%s", (_name, component) => {
    render(component as typeof AppMenu);
    expect(upstreamLinks()).toEqual([]);
  });

  test("map tools leave out the trail and transit layers", async () => {
    mapToolsStore.toggle();
    render(MapToolsFlyout);
    const sheet = await screen.findByRole("dialog", { name: "Layers" });
    expect(within(sheet).getByRole("switch", { name: "3D" })).toBeVisible();
    expect(screen.queryByRole("switch", { name: /trail|jeepney/i })).toBeNull();
  });
});

test("place sheets show no empty follow card or transit map link", () => {
  render(FollowPrompt, { note: "Follow us" });
  render(EntityPrintableMapLink, { lat: 10.64, lon: 122.23, name: "CAS" });
  expect(screen.queryByRole("complementary")).toBeNull();
  expect(screen.queryByRole("link")).toBeNull();
});

test("a hidden follow card uses up no views", () => {
  localStorage.clear();
  for (let i = 0; i < 4; i++) render(FollowPrompt, { note: "Follow us" });
  expect(localStorage.getItem(FOLLOW_PROMPT_KEY)).toBeNull();
});

test("a saved trail layer stays off", () => {
  localStorage.setItem("makiling-trail-layer", "true");
  expect(new TrailStore().enabled).toBe(false);
});

describe("UPV hides class features", () => {
  const CLASS_WORDS = /planner|final exams|today|class|course/i;

  test("no planner, finals or today in the navigation", async () => {
    render(DesktopTopBar);
    render(MobileBottomNav);
    const [you] = screen.getAllByRole("button", { name: "You" });
    await fireEvent.click(you as HTMLElement);
    await screen.findByRole("dialog", { name: "You" });
    expect(screen.queryByRole("button", { name: CLASS_WORDS })).toBeNull();
    expect(
      screen.getByRole("button", { name: "Academic calendar" }),
    ).toBeVisible();
  });

  test("first-run tips and map layers leave classes out", async () => {
    render(FirstRunTips, { ondismiss: () => {}, onguide: () => {} });
    expect(screen.queryByText(CLASS_WORDS)).toBeNull();
    mapToolsStore.close();
    mapToolsStore.toggle();
    render(MapToolsFlyout);
    await screen.findByRole("dialog", { name: "Layers" });
    expect(screen.queryByRole("switch", { name: "My classes" })).toBeNull();
  });

  test.each(["planner", "friends", "today", "finals"] as const)(
    "opening %s stays on the map",
    (screenId) => {
      sidebarStore.changeOpened(screenId);
      expect(sidebarStore.panelOpen).toBe("map");
    },
  );

  test("class queries are ignored", () => {
    for (const category of ["class", "classes"] as const) {
      queryStore.updateQuery({ type: "result", category, value: "CMSC 12" });
      expect(queryStore.category).toBeNull();
      queryStore.hydrateQuery({ type: "result", category, value: "CMSC 12" });
      expect(queryStore.category).toBeNull();
      queryStore.addRecentSearch({ category, value: "CMSC 12" });
      expect(queryStore.recentSearches).toEqual([]);
    }
  });

  test("room rows have no class count chip", () => {
    const { container } = render(RoomDisplay, {
      room: { code: "CAS 101" } as RoomData,
      searchInput: "",
      classCount: 3,
    });
    expect(container.querySelector(".class-count")).toBeNull();
  });
});

describe("UPV screens name UPV, not UPLB", () => {
  const UPLB_WORDS = /UPLB|Los Ba[nñ]os|Laguna|\bAMIS\b|\bOSA\b|jeepney/i;

  test.each([
    ["landing", LandingModal],
    ["hotlines", HotlinesModal],
    ["privacy", PrivacyModal],
    ["student orgs", StudentOrgsModal],
    ["app menu", AppMenu],
  ])("%s", (_name, component) => {
    render(component as typeof AppMenu);
    expect(document.body.textContent).not.toMatch(UPLB_WORDS);
  });

  test("map searches and the contributor license", () => {
    expect(getGoogleMapsPinUrl(10.64, 122.23, "CAS")).toContain(
      encodeURIComponent("CAS, UPV, Miagao"),
    );
    expect(CONTRIBUTOR_LICENSE_GRANT).toContain("Room TBA UPV team");
  });
});

describe("UPV shows no facts collected for UPLB", () => {
  test("hotlines list UPV and Miagao numbers", () => {
    render(HotlinesModal);
    const calls = screen.getAllByRole("link", { name: /^Call / });
    expect(calls.map((link) => link.getAttribute("href"))).toEqual([
      "tel:911",
      "tel:+63333158301",
      "tel:+639105956538",
      "tel:+639985986217",
      "tel:+63333270079",
      "tel:+63333278612",
      "tel:+639120833826",
      "tel:+63333152270",
      "tel:+639639866435",
    ]);
  });

  test("UP dorms show the UPV curfew and no OSA link", () => {
    const dorm = {
      id: 1,
      dormName: "Balay Lampirong",
      lat: 10.64,
      lon: 122.23,
      amenities: [],
      contactPhone: [],
      isUpManaged: true,
      version: 1,
    } as unknown as DormData;
    queryStore.hydrateQuery({
      category: "dorm",
      type: "result",
      value: dorm.dormName,
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 503 })),
    );
    render(DormResultHost, { props: { dorm } });
    vi.unstubAllGlobals();
    expect(screen.getAllByText("Balay Lampirong").length).toBeGreaterThan(0);
    expect(screen.getByText(/Curfew is 9 PM–5:30 AM/)).toBeVisible();
    expect(screen.queryByRole("link", { name: /OSA/ })).toBeNull();
  });

  test("a building sharing a UPLB name gets no UPLB photo or outline", () => {
    expect(landmarkImages({ name: "AFBED Building" })).toEqual([]);
    expect(bundledFootprint("AFBED Building")).toBeUndefined();
  });
});
