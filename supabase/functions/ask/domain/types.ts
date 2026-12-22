/** The vocabulary of the Ask feature. No I/O, no vendor names. */

export interface Pool {
  id: string;
  slug: string;
  name: string;
}

/** A stored piece of a pool's text, such as "John 3:16-19". */
export interface Passage {
  ref: string;
  text: string;
  pool: Pool;
}

export interface Question {
  question: string;
  /** What the reader had open, such as "John 3" or "John 3:16". */
  passageRef: string | null;
  poolSlugs: string[];
}

export interface Citation {
  ref: string;
  /** Pool slug. */
  pool: string;
  poolName: string;
}

export interface Answer {
  answer: string;
  citations: Citation[];
  /** True when no answer was given from the pools. */
  refused: boolean;
  /** True when `answer` points to crisis support instead. */
  crisis: boolean;
  /** Questions the person has left today, when this one was counted. */
  questionsLeft?: number;
}
