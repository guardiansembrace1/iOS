import { crisisAnswer, notFoundAnswer } from "../domain/answers.ts";
import { endAtSentence, resolveCitations } from "../domain/citations.ts";
import { suggestsCrisis } from "../domain/crisis.ts";
import { AskError } from "../domain/errors.ts";
import { DAILY_QUESTIONS, QUESTIONS_PER_PASSAGE } from "../domain/limits.ts";
import { chapterRefsIn } from "../domain/references.ts";
import type { Answer, Passage, Question } from "../domain/types.ts";
import type { AnswerWriter, Caller, PassageLibrary, RateLimiter } from "./ports.ts";

export const MAX_QUESTION_LENGTH = 500;

export interface AskDependencies {
  rateLimiter: RateLimiter;
  library: PassageLibrary;
  writer: AnswerWriter;
}

export type AskQuestion = (question: Question, caller: Caller) => Promise<Answer>;

/**
 * Answers from the selected pools or not at all.
 *
 * The order matters. Crisis comes first so that nobody in danger is told to
 * sign in, that their question is too long or that they have asked too often.
 */
export function createAskQuestion({ rateLimiter, library, writer }: AskDependencies): AskQuestion {
  return async ({ question, passageRef, poolSlugs }, caller) => {
    if (suggestsCrisis(question)) return crisisAnswer();

    if (!caller.userId) {
      throw new AskError("sign_in_required", "Please sign in to ask a question.");
    }

    if (question.length > MAX_QUESTION_LENGTH) {
      throw new AskError(
        "question_too_long",
        `Please keep your question under ${MAX_QUESTION_LENGTH} characters.`
      );
    }

    const quota = await rateLimiter.consume(caller.userId, passageRef);
    if (!quota.allowed) {
      throw new AskError(
        "rate_limited",
        quota.limit === "passage"
          ? `You've asked ${QUESTIONS_PER_PASSAGE} questions about this passage today. Open the chapter to read more, or ask about another verse.`
          : `You've used your ${DAILY_QUESTIONS} questions for today. They come back at midnight.`,
        quota.retryAfterSeconds
      );
    }

    const questionsLeft = quota.questionsLeft;
    const pools = await library.findPools(poolSlugs);
    if (pools.length !== new Set(poolSlugs).size) {
      throw new AskError("unknown_pool", "One of the selected texts is not available.");
    }

    // Search finds passages by meaning. A chapter that is open, or named in the
    // question, is looked up directly because its name says little about it.
    const [named, found] = await Promise.all([
      library.chapters(chapterRefsIn(`${passageRef ?? ""}\n${question}`), pools),
      library.search(question, pools),
    ]);
    const passages = withoutRepeats([...named, ...found]);
    if (passages.length === 0) return { ...notFoundAnswer(), questionsLeft };

    const draft = await writer.write({ question, passageRef, passages });
    if (draft.status === "crisis") return { ...crisisAnswer(), questionsLeft };
    if (draft.status === "not_in_passages") return { ...notFoundAnswer(), questionsLeft };

    const { text, citations } = resolveCitations(endAtSentence(draft.text), passages, {
      namePools: pools.length > 1,
    });
    // An answer that cites nothing cannot be traced to a pool, so it is not given.
    if (citations.length === 0) return { ...notFoundAnswer(), questionsLeft };

    return { answer: text, citations, refused: false, crisis: false, questionsLeft };
  };
}

function withoutRepeats(passages: Passage[]): Passage[] {
  const byKey = new Map(passages.map((p) => [`${p.pool.id}:${p.ref}`, p]));
  return [...byKey.values()];
}
