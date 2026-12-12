/** What the use case needs from the outside world. Adapters implement these. */
import type { Passage, Pool } from "../domain/types.ts";

export interface RateLimiter {
  /** Counts one request by this caller. */
  consume(caller: Caller): Promise<{ allowed: boolean; retryAfterSeconds: number }>;
}

export interface Caller {
  userId: string | null;
  ip: string | null;
}

export interface PassageLibrary {
  /** Active pools among these slugs. Unknown slugs are left out. */
  findPools(slugs: string[]): Promise<Pool[]>;
  /** Passages relevant to the question, best first. Empty when none are. */
  search(question: string, pools: Pool[]): Promise<Passage[]>;
  /** Whole chapters, in reading order. Refs that do not exist are left out. */
  chapters(chapterRefs: string[], pools: Pool[]): Promise<Passage[]>;
}

export type Draft =
  /** `text` cites passages by position: [1] is the first one given. */
  | { status: "answered"; text: string }
  | { status: "not_in_passages" }
  | { status: "crisis" };

export interface AnswerWriter {
  write(input: {
    question: string;
    passageRef: string | null;
    passages: Passage[];
  }): Promise<Draft>;
}
