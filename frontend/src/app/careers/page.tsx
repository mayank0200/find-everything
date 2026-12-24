import { InfoPage } from "@/components/InfoPage";
export default function CareersPage() {
  return (
    <InfoPage
      eyebrow="Build With Us"
      title="Careers at Find Everything"
      sections={[
        { heading: "Engineering & AI", body: "Full-stack engineers (Next.js, TypeScript, FastAPI, PostgreSQL/PostGIS/pgvector) passionate about hyperlocal search and grounded RAG assistants." },
        { heading: "City Operations — Jaipur", body: "Help onboard local cafes, boutique stays, event curators, and neighborhood shops across the Pink City." },
      ]}
    />
  );
}
