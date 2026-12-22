import PageHeader from "@/components/PageHeader";

// DRAFT. Written from what the code does. The ministry must read and approve it
// before release. Update it whenever the app starts keeping or sharing more.
const UPDATED = "December 16, 2026";

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "Reading the Bible",
    body: [
      "You need an account to use the app. Your saved verses, notes and reading plan stay on your device and we can't see them. Deleting the app deletes them.",
      "There are no ads, and we don't track you across other apps or websites.",
    ],
  },
  {
    title: "Asking a question",
    body: [
      "When you use Ask, your question goes to our server and then to an outside AI company that writes the answer: Anthropic, which makes Claude, or OpenAI. Please don't include private details.",
      "We don't keep your question. The AI company may keep it for a short time to check for misuse, as its own terms allow.",
      "Each account can ask 15 questions a day. To keep to that, we count your questions for the day, and which verse they were about. We don't keep the questions."
    ],
  },
  {
    title: "Volunteering",
    body: [
      "If you apply, we keep the name, email, phone number and answers you give us. Only our team sees them, and we use them to reply to you about volunteering.",
      "If you create an account, we keep your name and email so you can sign in. We send account emails, like the confirmation link, through Resend.",
      "If you become a volunteer, we also keep your notes and the opportunities you sign up for. Our admins can see your name, your email and what you signed up for.",
    ],
  },
  {
    title: "Giving",
    body: [
      "Donations are made on Zeffy's website, outside this app. We never see your card details. Zeffy's own privacy policy applies there.",
    ],
  },
  {
    title: "Who helps us run the app",
    body: [
      "Supabase stores our data, Anthropic or OpenAI writes the answers in Ask, and Resend delivers our emails. We don't sell your information to anyone.",
    ],
  },
  {
    title: "Deleting your information",
    body: [
      "You can delete your account in Profile. That also removes your notes, sign-ups and application. If you applied but have no account, email us and we will delete your application.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="p-5 pb-10">
      <PageHeader
        title="Privacy"
        subtitle={`Last updated ${UPDATED}`}
        back={{ href: "/profile", label: "Profile" }}
      />
      {SECTIONS.map(({ title, body }) => (
        <section key={title} className="mb-6">
          <h2 className="mb-1.5 text-base font-semibold text-[var(--color-ink)]">{title}</h2>
          {body.map((text) => (
            <p key={text} className="mb-2 text-sm leading-relaxed text-[var(--color-ink)]">
              {text}
            </p>
          ))}
        </section>
      ))}
      <h2 className="mb-1.5 text-base font-semibold text-[var(--color-ink)]">Questions</h2>
      <p className="text-sm leading-relaxed text-[var(--color-ink)]">
        Email{" "}
        <a
          href="mailto:info@guardiansembrace.org"
          className="font-semibold text-[var(--color-gold-dark)] underline"
        >
          info@guardiansembrace.org
        </a>
        .
      </p>
    </div>
  );
}
