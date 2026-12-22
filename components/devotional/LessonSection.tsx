/** One titled part of a lesson, such as the opening prayer or the teaching. */
export default function LessonSection({
  heading,
  paragraphs,
}: {
  heading: string;
  paragraphs: string[];
}) {
  return (
    <section className="mb-6">
      {heading && (
        <h2 className="mb-2 font-[family-name:var(--font-heading)] text-xl text-[var(--color-ink)]">
          {heading}
        </h2>
      )}
      <div className="space-y-3 text-[15px] leading-relaxed text-[var(--color-ink)]">
        {paragraphs.map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </div>
    </section>
  );
}
