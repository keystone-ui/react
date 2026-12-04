"use client";

import { Button } from "@keystoneui/react/button";
import { Spinner } from "@keystoneui/react/spinner";
import { useState } from "react";

export default function SpinnerWithButton() {
  const [loading, setLoading] = useState(false);

  const handleClick = () => {
    setLoading(true);
    setTimeout(() => setLoading(false), 2000);
  };

  return (
    <div className="flex items-center gap-4">
      <Button disabled={loading} onClick={handleClick}>
        {/* Both labels share one grid cell and the inactive one is hidden,
            so the button is as wide as the longer label and doesn't push
            its neighbour when it starts processing. */}
        <span className="grid *:col-start-1 *:row-start-1 *:inline-flex *:items-center *:justify-center *:gap-2">
          <span className={loading ? "invisible" : undefined}>Submit</span>
          <span className={loading ? undefined : "invisible"}>
            <Spinner />
            Processing...
          </span>
        </span>
      </Button>
      <Button disabled variant="outline">
        <Spinner />
        Loading...
      </Button>
    </div>
  );
}
