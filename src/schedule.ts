
export type ScheduleTime = {
  day: string;
  start_time: string;
  end_time: string;
};

/**
 * Checks whether two tutoring sessions overlap.
 * Sessions on different days do not conflict.
 * Sessions that touch at the boundary do not conflict.
 */
export function hasConflict(
  candidate: ScheduleTime,
  existing: ScheduleTime
): boolean {
  if (candidate.day !== existing.day) {
    return false;
  }

  const candidateStart = toMinutes(candidate.start_time);
  const candidateEnd = toMinutes(candidate.end_time);
  const existingStart = toMinutes(existing.start_time);
  const existingEnd = toMinutes(existing.end_time);

  if (
    candidateStart === null ||
    candidateEnd === null ||
    existingStart === null ||
    existingEnd === null
  ) {
    return false;
  }

  if (
    candidateStart >= candidateEnd ||
    existingStart >= existingEnd
  ) {
    return false;
  }

  return (
    candidateStart < existingEnd &&
    candidateEnd > existingStart
  );
}

function toMinutes(time: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);

  if (!match) {
    return null;
  }

  return Number(match[1]) * 60 + Number(match[2]);
}
