import React, { useRef, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Sparkles } from "lucide-react";
import "./narrative.css";

export function Passage({ story }) {
  return (
    <div className="rsPassage">
      <small>
        {story.edited ? "Reviewer edited" : "AI-assisted draft"} ·{" "}
        {story.audience}
      </small>
      {story.text}
    </div>
  );
}

export function ReviewNarrative({ story, save, close, title }) {
  const ref = useRef(null);
  const [text, set] = useState(story.text);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const limit = story.limit;
  const clean = text.trim().replace(/\s+/g, " ");
  return createPortal(
    <dialog
      className="rsReview"
      aria-label="Review narrative"
      ref={ref}
      onCancel={close}
    >
      <div className="rsReviewHead">
        <Sparkles size={19} /> Narrative review · {title}
      </div>
      <div className="rsReviewBody">
        <section>
          <h3>{story.audience} draft</h3>
          <p>
            SiteLens combines AI-assisted passages written in advance with
            calculations from this selection. No live AI service receives sample
            data.
          </p>
          <label>
            Report narrative
            <textarea
              value={text}
              maxLength={limit}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <div className="rsReviewStatus">
            <span>
              {text.length} / {limit}
            </span>
            <button onClick={() => set(story.original)}>Restore draft</button>
          </div>
          <p>
            Edits replace this paragraph only. Check any changes against the
            evidence. They stay with this selection and audience until you leave
            Report Studio.
          </p>
        </section>
        <section>
          <h3>Supporting evidence</h3>
          <dl>
            {story.facts.map(([name, value]) => (
              <React.Fragment key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </React.Fragment>
            ))}
          </dl>
          <p>USGS Cape Cod PFAS v2.0 · DOI 10.5066/P145WXTD</p>
        </section>
      </div>
      <div className="rsReviewActions">
        <button onClick={close}>Cancel</button>
        <button
          disabled={!clean || clean.length > limit}
          onClick={() => save(clean)}
        >
          Apply narrative
        </button>
      </div>
    </dialog>,
    document.body,
  );
}
