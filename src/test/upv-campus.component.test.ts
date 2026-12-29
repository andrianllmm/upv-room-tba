/** The config this fork ships. Every other test runs on the upstream one. */
import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { describe, expect, test, vi } from "vitest";
import DesktopTopBar from "@ui/map-chrome/DesktopTopBar.svelte";
import AppMenu from "@ui/status-bar/AppMenu.svelte";
import FeedbackPanel from "@ui/modal/FeedbackPanel.svelte";
import ContributorsModal from "@ui/modal/ContributorsModal.svelte";
import MapToolsFlyout from "@ui/MapToolsFlyout.svelte";
import { MAP_REGION_MAX_BOUNDS } from "@constants/map-terrain";
import { COMMUNITY_LINKS } from "@constants/community-links";
import { mapToolsStore } from "@lib/store.svelte";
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
