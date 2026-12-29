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

// The legend reads campus data from the app root's context.
vi.mock("@lib/context", () => ({
  getAppData: () => () => ({ events: null, loaded: false }),
}));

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
