"use client";
import "./text.css";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="text-page lost">
      <h1>This page broke.</h1>
      <div>
        <p>Your saved work is still on this device. Try again first. If that does not help, reload the page or open the logo as a smaller file.</p>
        <div className="text-buttons">
          <button type="button" className="button" onClick={reset}>
            Try again
          </button>
        </div>
      </div>
    </section>
  );
}
