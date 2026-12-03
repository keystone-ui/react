"use client";

import { Marker, MarkerContent, MarkerIcon } from "@keystoneui/react/marker";
import { Bot, Search, UserRound } from "lucide-react";

export default function MarkerWithIcon() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <Marker>
        <MarkerIcon>
          <Bot />
        </MarkerIcon>
        <MarkerContent>Agent joined the conversation</MarkerContent>
      </Marker>
      <Marker>
        <MarkerIcon>
          <Search />
        </MarkerIcon>
        <MarkerContent>Looked up order 4821</MarkerContent>
      </Marker>
      <Marker variant="separator">
        <MarkerIcon>
          <UserRound />
        </MarkerIcon>
        <MarkerContent>Handed to a person</MarkerContent>
      </Marker>
    </div>
  );
}
