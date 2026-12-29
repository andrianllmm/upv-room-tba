# UPV map data

The starting data for the Miagao campus. After it is loaded, edit it in the app.

```sh
bunx drizzle-kit push   # empty database only
bun run seed:upv        # fills empty tables only, so a rerun is safe
```

| File | Contents | Source |
| --- | --- | --- |
| `data/upv-campus/campus.json` | Buildings, dorms, places, terms | OpenStreetMap, read 2026-12-29. Each entry links to its map object |
| `src/constants/upv-building-footprints.json` | Outlines for the 3D view | OpenStreetMap |
| `src/generated/upv-walk-graph.json` | Walking paths | OpenStreetMap, through osmnx |

- **License:** this data stays under the [ODbL](https://www.openstreetmap.org/copyright), not CC BY 4.0. Fix a wrong name or position in OpenStreetMap too.
- **Terms** run from the first class day to the last final exam in the [AY 2026-2027 undergraduate calendar](https://our.upv.edu.ph/images/academic-calendar/academic_calendar_26_27-undergraduate.pdf).
- **Food** is limited to entries edited in OpenStreetMap since October 2025. Other places were picked by hand, and some entries are older. An edit doesn't prove a place is still open.
- **Rooms** need a campus survey. No public list was found.

## Rebuild the walking paths

```sh
uv run --no-project --with osmnx python -c "
import osmnx as ox
g = ox.graph_from_bbox((122.213, 10.630, 122.243, 10.662), network_type='all')
ox.save_graphml(g, 'miagao.graphml')"
bun scripts/build-walk-graph.ts miagao.graphml src/generated/upv-walk-graph.json
```

## To confirm on campus

- **UPV Main Library:** OpenStreetMap still marked it as under construction in June 2026.
- **College of Management:** two buildings carry the name, one of them the old SoTech building.
- **Old Library Building:** its current use. The museum is pinned beside it.
- **Balay Iskolar:** left out. It is in OpenStreetMap, but not in UPV's list of dorms.
- **Aliases** such as RRC, HSU, SSF and Wet Lab 1 are marked unverified.
- **Unnamed buildings:** many outlines on campus have no name in OpenStreetMap.
