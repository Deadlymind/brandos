import { Plus } from "lucide-react";
import Link from "next/link";
import { Headline } from "../Headline";
import { pageMetadata } from "../product";
import "../text.css";

export const metadata = pageMetadata("/faq/", "FAQ", "Which logo file is best, what the browser remembers, how to print the guide and what the typefaces may be used for.");

const answers = [
  ["Where are my files processed?", "In this browser tab. The logo, the fonts and the finished files are never sent to a server."],
  ["Which logo file is best?", "An SVG, because its outlines stay sharp in every size and can change colour. A PNG at least 1000 pixels wide is the next best choice. SVG files with gradients, masks or live text are kept as pictures."],
  ["Can I change a sampled colour?", "Yes. Every colour has a field for its hex value, and each one can become the primary colour. The other four can also be worked out again from the primary one."],
  ["Why is my text black on some colours and white on others?", "The guide takes white wherever it reaches a contrast of 4.5 to 1, and black everywhere else. The page with the colour pairs shows the ratio of every combination."],
  ["Can a printer use the PDF?", "For a printed copy of the guide, yes. It has embedded fonts, sharp shapes and pages of 210 by 210 millimetres in RGB, without bleed. The CMYK values in it are worked out without a print profile, so agree on the exact inks with your printer."],
  ["May I use the typefaces for my company?", "The eight families that belong to BrandOS are published under the SIL Open Font License, which allows commercial use. Their licence texts are in the kit. For a font you bring along, its own licence counts."],
  ["How do I keep my work?", "This browser saves a draft while you work. Save the project file to move it to another computer or to keep several brands."],
  ["What does this browser remember?", "Your draft with its logo and font, the language, the light or dark theme and which of the two designs you use. The privacy page has a button that clears the saved work."],
] as const;

const facts = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: answers.map(([question, answer]) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })) };

export default function Page() {
  return (
    <article className="text-page">
      <Headline>FAQ</Headline>
      <div className="rows answers">
        {answers.map(([question, answer], index) => (
          <details key={question} open={index === 0}>
            <summary>
              {question}
              <Plus size={22} aria-hidden="true" />
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
      <div className="text-buttons">
        <Link href="/editor/" className="button">
          Open editor
        </Link>
        <Link href="/guide/" className="button quiet">
          How it works
        </Link>
      </div>
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: constants of this file
        dangerouslySetInnerHTML={{ __html: JSON.stringify(facts) }}
      />
    </article>
  );
}
