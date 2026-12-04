"use client";

import { Button } from "@keystoneui/react/button";
import { ArrowRight, LoaderCircle as Loader2, Mail, Send } from "lucide-react";
import { useState } from "react";

export default function ButtonCustomLoading() {
  const [isLoading, setIsLoading] = useState(false);

  const toggleLoading = () => setIsLoading(!isLoading);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Button onClick={toggleLoading} size="sm" variant="outline">
          {/* Both labels share one grid cell, so the button keeps the width
              of the longer one when its label changes. */}
          <span className="grid *:col-start-1 *:row-start-1">
            <span className={isLoading ? "invisible" : undefined}>
              Start Loading
            </span>
            <span className={isLoading ? undefined : "invisible"}>
              Stop Loading
            </span>
          </span>
        </Button>
      </div>
      <div className="flex flex-wrap gap-4">
        <Button disabled={isLoading}>
          {/* The spinner takes the icon's place, so the button keeps its
              width and the buttons beside it stay put. */}
          {isLoading ? <Loader2 className="animate-spin" /> : <Send />}
          Manual loader
        </Button>
        <Button isLoading={isLoading} variant="secondary">
          <Mail />
          With left icon
        </Button>
        <Button isLoading={isLoading} variant="outline">
          With right icon
          <ArrowRight />
        </Button>
      </div>
    </div>
  );
}
