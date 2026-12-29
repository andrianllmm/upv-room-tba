/**
 * Load the UPV Miagao starting data (data/upv-campus/campus.json) into
 * DATABASE_URL. Sources and open questions: docs/upv-data.md.
 *
 *   bun run seed:upv              # fill the empty tables; safe to rerun
 *   bun run seed:upv -- --dry-run # print the counts, no DB access
 *
 * Buildings, rooms, dorms and places are each skipped once they hold any row, so a
 * rerun never brings back something renamed or deleted in the app.
 */
import { randomUUID } from "node:crypto";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import {
  aliasesTable,
  buildingsTable,
  dormsTable,
  placesTable,
  roomsTable,
  termsTable,
  updateTable,
} from "@drizzle/schema";
import { SYNC_TABLE_NAMES } from "@lib/local/data/sync-keys";
import { normalizeAlias } from "@lib/site";
import sample from "../data/sample-campus/campus.json";
import campus from "../data/upv-campus/campus.json";
import { loadEnv } from "./load-env";

loadEnv();

type Building = (typeof campus.buildings)[number] & { aliases?: string[] };
type Room = {
  code: string;
  building: string;
  directions: string;
  category?: string;
  fullName?: string;
  aliases?: string[];
};
type Place = (typeof campus.places)[number] & { hours?: string };

async function main() {
  if (process.argv.includes("--dry-run")) {
    console.log(
      `Dry run: ${campus.buildings.length} buildings, ${campus.rooms.length} rooms, ${campus.dorms.length} dorms, ` +
        `${campus.places.length} places, ${campus.terms.length} terms.`,
    );
    return;
  }

  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) throw new Error("DATABASE_URL is required");
  const pool = new pg.Pool({ connectionString });
  const db = drizzle(pool);

  try {
    await db.transaction(async (tx) => {
      const buildingRows = await tx
        .select({ id: buildingsTable.id, name: buildingsTable.buildingName })
        .from(buildingsTable);
      const sampleNames = new Set(sample.buildings.map((b) => b.name));
      if (buildingRows.some((row) => sampleNames.has(row.name))) {
        throw new Error(
          "This database holds the fictional sample campus. Use an empty one.",
        );
      }

      // terms_single_default allows one default, so keep an existing one.
      const terms = await tx
        .select({ isDefault: termsTable.isDefault })
        .from(termsTable);
      const hasDefault = terms.some((term) => term.isDefault);
      const addedTerms = await tx
        .insert(termsTable)
        .values(
          campus.terms.map((term) => ({
            ...term,
            isDefault: term.isDefault && !hasDefault,
          })),
        )
        .onConflictDoNothing();
      console.log(`terms: +${addedTerms.rowCount ?? 0}`);

      const newBuildings =
        buildingRows.length === 0 ? (campus.buildings as Building[]) : [];
      for (const building of newBuildings) {
        const [row] = await tx
          .insert(buildingsTable)
          .values({
            buildingName: building.name,
            buildingType: building.type as "admin" | "non-admin",
            lat: building.lat,
            lon: building.lon,
            directions: "",
          })
          .returning({ id: buildingsTable.id });
        for (const alias of building.aliases ?? []) {
          await tx
            .insert(aliasesTable)
            .values({
              alias,
              normalizedAlias: normalizeAlias(alias),
              targetType: "building",
              targetId: row.id,
              source: "upv_campus",
            })
            .onConflictDoNothing();
        }
      }
      console.log(`buildings: +${newBuildings.length}`);

      const roomRows = await tx
        .select({ id: roomsTable.id })
        .from(roomsTable)
        .limit(1);
      const newRooms = roomRows.length === 0 ? (campus.rooms as Room[]) : [];
      const buildingIds = new Map(
        (
          await tx
            .select({
              id: buildingsTable.id,
              name: buildingsTable.buildingName,
            })
            .from(buildingsTable)
        ).map((row) => [row.name, row.id]),
      );
      for (const { code, building, aliases = [], ...room } of newRooms) {
        const buildingId = buildingIds.get(building);
        if (buildingId === undefined) {
          throw new Error(`Room ${code}: no building named "${building}".`);
        }
        const [row] = await tx
          .insert(roomsTable)
          .values({ ...room, roomCode: code, buildingId })
          .returning({ id: roomsTable.id });
        for (const alias of aliases) {
          await tx
            .insert(aliasesTable)
            .values({
              alias,
              normalizedAlias: normalizeAlias(alias),
              targetType: "room",
              targetId: row.id,
              source: "upv_campus",
            })
            .onConflictDoNothing();
        }
      }
      console.log(`rooms: +${newRooms.length}`);

      const dormRows = await tx
        .select({ id: dormsTable.id })
        .from(dormsTable)
        .limit(1);
      const newDorms = dormRows.length === 0 ? campus.dorms : [];
      if (newDorms.length > 0) {
        await tx.insert(dormsTable).values(
          newDorms.map(({ name, osm, ...dorm }) => ({
            ...dorm,
            dormName: name,
            osmLink: osm,
          })),
        );
      }
      console.log(`dorms: +${newDorms.length}`);

      const placeRows = await tx
        .select({ id: placesTable.id })
        .from(placesTable)
        .limit(1);
      const newPlaces =
        placeRows.length === 0 ? (campus.places as Place[]) : [];
      if (newPlaces.length > 0) {
        await tx
          .insert(placesTable)
          .values(newPlaces.map(({ osm: _osm, ...place }) => place));
      }
      console.log(`places: +${newPlaces.length}`);

      // New sync keys make open clients fetch the tables again.
      for (const tableName of new Set([
        ...SYNC_TABLE_NAMES,
        "jeepney_routes",
      ])) {
        await tx
          .insert(updateTable)
          .values({ tableName, syncKey: randomUUID() })
          .onConflictDoUpdate({
            target: updateTable.tableName,
            set: { syncKey: randomUUID() },
          });
      }
    });
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
