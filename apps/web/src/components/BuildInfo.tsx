import { useState } from "react";

export default function BuildInfo({ commit }: { commit: string }) {
  const [clicks, setClicks] = useState(0);

  return (
    <button type="button" onClick={() => setClicks(clicks + 1)}>
      React is working (build {commit}) · clicked {clicks}
    </button>
  );
}
