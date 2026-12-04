"use client";

import {
  Attachment,
  AttachmentContent,
  AttachmentFileIcon,
  AttachmentMedia,
  AttachmentRemove,
  AttachmentTitle,
} from "@keystoneui/react/attachment";

const sizes = ["default", "sm", "xs"] as const;

export default function AttachmentSizes() {
  return (
    <div className="flex flex-col items-start gap-3">
      {sizes.map((size) => (
        <Attachment key={size} size={size}>
          <AttachmentMedia>
            <AttachmentFileIcon file={{ name: "orders.csv" }} />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>orders.csv</AttachmentTitle>
          </AttachmentContent>
          <AttachmentRemove name="orders.csv" />
        </Attachment>
      ))}
    </div>
  );
}
