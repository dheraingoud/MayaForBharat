// Example of a complete interactive tool page.
import { Page, PageHeader, Plot, Segmented, Slider, Stat, Studio } from "@maya/kit";
import { useMemo, useState } from "react";

const SAMPLES = Array.from({ length: 40 }, (_, i) => ({ x: i / 4, noise: Math.sin(i * 12.9898) * 4 }));

export default function Lab() {
  const [slope, setSlope] = useState(1.5);
  const [intercept, setIntercept] = useState(2);
  const [spread, setSpread] = useState("Low");

  const points = useMemo(() => SAMPLES.map(({ x, noise }) => ({ x, y: 1.5 * x + 2 + noise * (spread === "Low" ? 0.4 : 1.2) })), [spread]);
  const line = points.map(({ x }) => ({ x, y: slope * x + intercept }));
  const error = points.reduce((sum, point, i) => sum + (point.y - line[i].y) ** 2, 0) / points.length;

  return (
    <Page>
      <PageHeader eyebrow="Regression" title="Fit the line yourself" subtitle="Move the sliders and watch the error change." />
      <Studio
        picker={<Segmented label="Noise" options={["Low", "High"]} value={spread} onChange={setSpread} />}
        visual={<Plot xLabel="Hours studied" yLabel="Score" series={[{ name: "Students", type: "scatter", data: points }, { name: "Your line", data: line }]} />}
        controls={
          <>
            <Slider label="Slope" value={slope} min={0} max={4} step={0.1} onChange={setSlope} />
            <Slider label="Intercept" value={intercept} min={-5} max={10} step={0.5} onChange={setIntercept} />
          </>
        }
        stats={<Stat label="Mean squared error" value={error.toFixed(2)} hint="Lower is a better fit" />}
      />
    </Page>
  );
}
