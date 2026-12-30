export function QualifierGuide({ pfas = false }) {
  return (
    <details>
      <summary>Reading qualifiers and limits</summary>
      <p>
        &lt; means non-detect. The number after it is an upper bound, not a
        measured concentration or zero. RL means laboratory reporting limit.
      </p>
      {pfas && (
        <p>
          RL/MQL is the lab reporting or quantitation limit. It can differ
          from the reported bound. A dash means no value was supplied.
          Screening uses the reported bound for non-detects.
        </p>
      )}
      <p>
        Some labs use J for estimated results and U for non-detects. These
        releases use &lt; for non-detects. SiteLens keeps source flags as
        supplied.{pfas && " Lowercase u is a separate flag. See the USGS data dictionary under Laboratory & limits."}
      </p>
    </details>
  );
}
