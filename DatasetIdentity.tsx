import { House, Layers } from "lucide-react";

export function DatasetIdentity({
  pfas = false,
  third = false,
}: {
  pfas?: boolean;
  third?: boolean;
}) {
  return (
    <>
      <b className="brand">
        <Layers size={31} />
        <span>
          Site<em>Lens</em>
        </span>
      </b>
      <select
        aria-label="SiteLens dataset"
        style={{ maxWidth: "min(26vw, 212px)", minWidth: 0 }}
        value={third ? "gelman" : pfas ? "pfas" : "cape"}
        onChange={(e) =>
          location.assign(
            import.meta.env.BASE_URL +
              (e.target.value === "gelman"
                ? "gelman/"
                : e.target.value === "pfas"
                  ? "pfas/"
                  : "app.html"),
          )
        }
      >
        <option value="cape">Cape Cod · Nitrate / Chloride</option>
        <option value="pfas">Cape Cod · PFAS</option>
        <option value="gelman">Gelman · 1,4-Dioxane</option>
      </select>
    </>
  );
}

export function MapHome({ recover }: { recover: () => void }) {
  return (
    <button
      className="mapHome"
      aria-label="Home"
      title="Home · Restore map and camera, keep filters"
      onClick={recover}
    >
      <House size={17} />
      <span>Home</span>
    </button>
  );
}
