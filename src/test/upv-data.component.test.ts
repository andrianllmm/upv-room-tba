/** The UPV starting data, checked against the config this fork ships. */
import { describe, expect, test, vi } from "vitest";
import { PLACE_CATEGORIES } from "@constants/place-categories";
import { normalizeRoomCategory } from "@constants/room-categories";
import { bundledFootprint } from "@lib/building-footprints";
import { distanceMeters } from "@lib/campus-route";
import { pointInPolygon } from "@lib/room-placement";
import { nearestNodeIndex, shortestPath } from "@lib/travel-graph/engine";
import { normalizeAlias } from "@lib/site";
import { loadTravelGraph } from "@lib/travel-graph/load";
import { holidaysWithin, milestonesForTerms } from "@lib/academic-milestones";
import { TERM_CALENDAR_WINDOWS } from "@lib/term-calendar";
import campus from "../../data/upv-campus/campus.json";
import { campusMap } from "../campus.config";

vi.unmock("../campus.config");

const pins = [...campus.buildings, ...campus.dorms, ...campus.places];

describe("UPV campus data", () => {
  test("every pin is unique, on the map and traceable", () => {
    const [[west, south], [east, north]] = campusMap.maxBounds;
    expect(new Set(pins.map((pin) => pin.name)).size).toBe(pins.length);
    for (const { name, lat, lon, osm } of pins) {
      expect(lon > west && lon < east, name).toBe(true);
      expect(lat > south && lat < north, name).toBe(true);
      expect(osm, name).toMatch(
        /^https:\/\/www\.openstreetmap\.org\/(node|way|relation)\/\d+$/,
      );
    }
  });

  test("places use known categories", () => {
    for (const place of campus.places) {
      expect(PLACE_CATEGORIES).toContain(place.category);
    }
  });

  test("rooms are unique, in a known building and categorised", () => {
    const buildings = new Set(campus.buildings.map((b) => b.name));
    const codes = campus.rooms.map((room) => normalizeAlias(room.code));
    expect(new Set(codes).size).toBe(codes.length);
    for (const room of campus.rooms) {
      expect(buildings.has(room.building), room.code).toBe(true);
      if ("category" in room) {
        expect(normalizeRoomCategory(room.category), room.code).not.toBeNull();
      }
    }
  });

  test("one alias never points to two buildings", () => {
    const aliases = campus.buildings.flatMap((building) =>
      "aliases" in building ? (building.aliases ?? []) : [],
    );
    expect(new Set(aliases).size).toBe(aliases.length);
  });

  test("every building pin sits inside its bundled outline", () => {
    for (const { name, lat, lon } of campus.buildings) {
      const outline = bundledFootprint(name)?.outline ?? [];
      const ring = outline.map(([x, y]) => ({ x, y }));
      expect(pointInPolygon({ x: lon, y: lat }, ring), name).toBe(true);
    }
  });

  test("walking paths reach every campus building", async () => {
    const graph = await loadTravelGraph();
    const node = (name: string) => {
      const pin = campus.buildings.find((building) => building.name === name);
      if (!pin) throw new Error(name);
      const index = nearestNodeIndex(graph, pin.lat, pin.lon);
      const gap = distanceMeters(pin, {
        lat: graph.lat[index] ?? 0,
        lon: graph.lng[index] ?? 0,
      });
      expect(gap, name).toBeLessThan(200);
      return index;
    };
    const from = node("Tomas Fonacier Hall");
    for (const { name } of campus.buildings) {
      expect(
        shortestPath(graph, from, node(name), "walk"),
        name,
      ).not.toBeNull();
    }
  });

  test("the calendar shows UPV dates for every term", () => {
    for (const { id, startsOn, endsOn } of campus.terms) {
      expect(TERM_CALENDAR_WINDOWS[id]).toMatchObject({ startsOn, endsOn });
      const dates = milestonesForTerms([id]);
      expect(
        dates.find((date) => date.label === "Start of classes")?.startsOn,
      ).toBe(startsOn);
      for (const date of dates) {
        expect(date.startsOn <= date.endsOn, date.label).toBe(true);
      }
    }
    const holidays = holidaysWithin("2026-08-01", "2027-07-31").map(
      (holiday) => holiday.label,
    );
    expect(holidays).toContain("Liberation of Panay");
    expect(holidays).not.toContain("Los Baños Day");
    expect(new Set(holidays).size).toBe(holidays.length);
  });
});
