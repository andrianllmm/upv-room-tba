import { campusFeatures } from "../campus.config";

export const CAMPUS_CURFEW = {
  hours: "10 PM–5 AM",
  noLoitering: "No loitering is allowed during curfew hours.",
  residentRule:
    "UP-managed dorm residents may not leave without an authorized guardian.",
  latePermit: "A late permit is required to return from 10 PM–12 midnight.",
  overnightPermit:
    "An overnight permit is required to return from 12 midnight–5 AM.",
} as const;

/** Curfew text on UP-managed dorm pages. UPV source: docs/upv-data.md. */
export const DORM_CURFEW_TEXT = campusFeatures.localContent
  ? `Curfew is ${CAMPUS_CURFEW.hours}. ${CAMPUS_CURFEW.latePermit}`
  : "Curfew is 9 PM–5:30 AM. File a late permit to return by 11 PM, or an overnight permit to return the next morning. File permits in person before 6 PM. Visitors are allowed 8 AM–8 PM.";
