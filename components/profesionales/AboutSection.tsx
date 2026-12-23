export function AboutSection({ bio }: { bio: string | null }) {
  if (!bio) return null;

  return (
    <section className="bg-white rounded-2xl border border-gray-200 p-5">
      <p className="text-brand-dark leading-relaxed whitespace-pre-line">{bio}</p>
    </section>
  );
}
