/** What a formula's plan says to pour a material from (V3-148): the planner works it out, the bench's add bar starts from it. */
export interface PlannedPour {
  /** Its bottle's id; null, the material as you have it; undefined, the plan does not say (one in drops). */
  readonly bottle: string | null | undefined;
  /** What is left to put, in mg; null when it is done or the plan does not say. */
  readonly goalMg: string | null;
}
