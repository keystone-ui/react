"use client";

import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentFileIcon,
  AttachmentMedia,
  AttachmentRemove,
  AttachmentTitle,
} from "@keystoneui/react/attachment";

export default function AttachmentDefault() {
  return (
    <Attachment className="w-full max-w-xs">
      <AttachmentMedia>
        <AttachmentFileIcon file={{ name: "invoice-4821.pdf" }} />
      </AttachmentMedia>
      <AttachmentContent>
        <AttachmentTitle>invoice-4821.pdf</AttachmentTitle>
        <AttachmentDescription>PDF · 218 KB</AttachmentDescription>
      </AttachmentContent>
      <AttachmentRemove name="invoice-4821.pdf" />
    </Attachment>
  );
}
