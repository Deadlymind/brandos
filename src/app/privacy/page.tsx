import { DesignNote } from "@/design/DesignSwitch";
import { Headline } from "../Headline";
import { pageMetadata } from "../product";
import { SavedWork } from "./SavedWork";
import "../text.css";

export const metadata = pageMetadata("/privacy/", "Privacy", "Logos, fonts and finished files stay on your device. What this browser stores, and how to clear it.");
export default function Page() {
  return (
    <article className="text-page">
      <Headline>Privacy</Headline>
      <div className="rows">
        <section>
          <h2>Files stay on your device</h2>
          <p>Logos and fonts are read, and PDF, ZIP and picture files are made, in this browser tab. None of them is sent to a server.</p>
        </section>
        <section>
          <h2>Saved work</h2>
          <div>
            <p>The brand you are working on is kept in the storage of this browser, together with its logo and font, so that you can go on later. Your language, the theme and the look of the brand on this site are kept there too.</p>
            <SavedWork />
          </div>
        </section>
        <section>
          <h2>What the server sees</h2>
          <div>
            <p>As with every website, the server that delivers these pages sees that somebody asked for them. There are no tracking or advertising cookies and no analytics. The typefaces come from this site as well.</p>
            <DesignNote />
          </div>
        </section>
        <section>
          <h2>Other Loadout apps</h2>
          <p>When you send a file to another app, it goes straight from this tab to the new one, on your device.</p>
        </section>
        <section>
          <h2>Downloads</h2>
          <p>A project file and a brand kit hold everything you have entered, the address included. Look at them before you pass them on.</p>
        </section>
      </div>
    </article>
  );
}
