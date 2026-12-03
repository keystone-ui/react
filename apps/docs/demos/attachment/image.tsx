"use client";

import {
  Attachment,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentRemove,
  AttachmentTitle,
  AttachmentTrigger,
} from "@keystoneui/react/attachment";

const images = [
  {
    name: "workspace.jpg",
    meta: "JPG · 820 KB",
    src: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=320&h=320&fit=crop",
  },
  {
    name: "desk.jpg",
    meta: "JPG · 1.1 MB",
    src: "https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=320&h=320&fit=crop",
  },
  {
    name: "office.jpg",
    meta: "JPG · 940 KB",
    src: "https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=320&h=320&fit=crop",
  },
];

export default function AttachmentImage() {
  return (
    <AttachmentGroup className="w-full max-w-sm">
      {images.map((image) => (
        <Attachment key={image.name} orientation="vertical">
          <AttachmentMedia variant="image">
            <img alt="" height={320} src={image.src} width={320} />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>{image.name}</AttachmentTitle>
            <AttachmentDescription>{image.meta}</AttachmentDescription>
          </AttachmentContent>
          <AttachmentActions>
            <AttachmentRemove className="bg-background/80" name={image.name} />
          </AttachmentActions>
          <AttachmentTrigger
            aria-label={`Open ${image.name}`}
            render={<a href={image.src} rel="noreferrer" target="_blank" />}
          />
        </Attachment>
      ))}
    </AttachmentGroup>
  );
}
