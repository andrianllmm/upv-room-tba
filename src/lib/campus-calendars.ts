import academicCalendar2024 from "../../data/academic-calendar-2024-2025.json";
import academicCalendar2025 from "../../data/academic-calendar-2025-2026.json";
import academicCalendar2026 from "../../data/academic-calendar-2026-2027.json";
import upvCalendar2026 from "../../data/upv-campus/academic-calendar-2026-2027.json";
import { campusFeatures } from "../campus.config";
import type { Milestone } from "./academic-calendar-pdf";

export type CampusCalendar = {
  terms: Record<
    string,
    {
      startsOn: string;
      endsOn: string;
      finalsStartsOn: string;
      finalsEndsOn: string;
      changeOfMatriculationEndsOn?: string;
    }
  >;
  milestones: Milestone[];
  holidays: { label: string; startsOn: string }[];
};

/** Registrar calendars for this campus. Sources for UPV: docs/upv-data.md. */
export const CAMPUS_CALENDARS = (
  campusFeatures.localContent
    ? [academicCalendar2024, academicCalendar2025, academicCalendar2026]
    : [upvCalendar2026]
) as CampusCalendar[];
