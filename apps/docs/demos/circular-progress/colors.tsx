"use client";

import { CircularProgress } from "@keystoneui/react/circular-progress";

export default function CircularProgressColors() {
  return (
    <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
      <CircularProgress color="default" value={60} />
      <CircularProgress color="success" value={80} />
      <CircularProgress color="warning" value={45} />
      <CircularProgress color="destructive" value={25} />
    </div>
  );
}
