# UPV map data

The starting data for the Miagao campus. After it is loaded, edit it in the app.

```sh
bunx drizzle-kit push   # empty database only
bun run seed:upv        # fills empty tables only, so a rerun is safe
```

| File | Contents | Source |
| --- | --- | --- |
| `data/upv-campus/campus.json` | Buildings, dorms, places, rooms, terms | OpenStreetMap, read 2026-12-29, with a link per entry. Rooms and terms: see below |
| `data/upv-campus/academic-calendar-2026-2027.json` | Term windows, student dates, holidays | See Calendar below |
| `src/constants/upv-building-footprints.json` | Outlines for the 3D view | OpenStreetMap |
| `src/generated/upv-walk-graph.json` | Walking paths | OpenStreetMap, through osmnx |

- **License:** this data stays under the [ODbL](https://www.openstreetmap.org/copyright), not CC BY 4.0. Fix a wrong name or position in OpenStreetMap too.
- **Terms** run from the first class day to the last final exam in the [AY 2026-2027 undergraduate calendar](https://our.upv.edu.ph/images/academic-calendar/academic_calendar_26_27-undergraduate.pdf).
- **Food** is limited to entries edited in OpenStreetMap since October 2025. Other places were picked by hand, and some entries are older. An edit doesn't prove a place is still open.
- **Rooms** cover Tomas Fonacier Hall and three in the College Union Building. The Tomas Fonacier Hall ones come from the CAS Student Council's floor plans ([facebook.com/UPVCASSC](https://www.facebook.com/UPVCASSC)) and the [CAS final exam schedule](https://drive.google.com/file/d/1_cYZYVFVuJMc5yquIZfM3tf84IA22R93/view) for second semester AY 2024-2025. Room numbers follow the schedule where the plans' legends repeat or skip one. Room codes are the schedule's own (R203), with the longer form as the full name, because search doesn't look at room aliases. The College Union Building ones come from the [Teaching and Learning Resource Center](https://tlrc.upv.edu.ph/avr) and the [2026 Citizen's Charter](https://www.upv.edu.ph/wp-content/uploads/2026/10/2026-UP-Visayas-Citizens-charter.pdf).

## Hotlines and dorm rules

| Data | File | Source |
| --- | --- | --- |
| UPV Security Service Force | `src/constants/emergency-hotlines.ts` | [2026 Citizen's Charter](https://www.upv.edu.ph/wp-content/uploads/2026/10/2026-UP-Visayas-Citizens-charter.pdf), PDF page 699 |
| UPV Health Services Unit | same | [UPV telephone directory](https://crs.upv.edu.ph/views/UPV-Telephone%20Directory.pdf), updated October 2015 |
| Miagao police, fire and DRRMO | same | [Municipality of Miagao](https://www.miagao.gov.ph/services/emergency-contacts/) |
| Dorm curfew, permits and visiting hours | `src/constants/campus-curfew.ts` | [Basic House Rules and Regulations](https://crs.upv.edu.ph/views/RSU_Basic%20House%20Rules%20and%20Regulations.pdf) |

## Calendar

Copied by hand from the AY 2026-2027 undergraduate calendar above, released 30 April 2026, and checked against its printed weekdays. It doesn't apply to graduate programs or UPHSI.

- **Left out:** dates for staff only, advance registration and UPCAT (no dates given), and Iloilo City Charter Day.
- **Lunar New Year** is on 6 February 2027. The PDF says 17 February, which was the 2026 date.
- **2027 holidays** match [Proclamation No. 1427](https://lawphil.net/executive/proc/proc2026/proc_1427_2026.html). Eid'l Fitr and Eid'l Adha are estimates until their own proclamations are out.
- **Grade submission** shows the last day of the printed range.

Each new year, add a file and list it in `src/lib/campus-calendars.ts`, then add its terms in the app.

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
- **Room 201 and the audio-visual rooms:** the plans show an "AVR CAS" on the second floor and a "CAS AVR" in the basement, but no Room 201 or 206. The schedule has both rooms, and an "AVHALL". Neither AVR is listed yet. AVHALL may be the CFOS AV Hall in Pidlaoan Hall.
- **Rooms 108, 109, 113, 114, 208 and 210 to 213:** on the plans, but under a wrong number and not in the schedule.
- **MILC:** the schedule doesn't say which MILC room. The alias points to the audio-visual room, which fits a class; the Interactive Classroom holds 15 to 20.
- **Conference rooms** in Villadolid, Pidlaoan and Umali Halls: in the Citizen's Charter, without a floor or name.
- **BA Rm 1 to 3:** in the schedule, building unknown.
- **Other buildings:** no rooms yet.
