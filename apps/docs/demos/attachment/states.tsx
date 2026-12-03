"use client";

import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentProgress,
  AttachmentRemove,
  AttachmentTitle,
} from "@keystoneui/react/attachment";
import { Spinner } from "@keystoneui/react/spinner";
import {
  CircleCheck,
  Clock,
  FileText,
  FileWarning,
  RefreshCw,
} from "lucide-react";

export default function AttachmentStates() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-2">
      <Attachment className="w-full" state="idle">
        <AttachmentMedia>
          <Clock />
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>receipt.jpg</AttachmentTitle>
          <AttachmentDescription>Ready to upload</AttachmentDescription>
        </AttachmentContent>
        <AttachmentRemove name="receipt.jpg" />
      </Attachment>
      <Attachment className="w-full" state="uploading">
        <AttachmentMedia>
          <Spinner />
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>statement-november.pdf</AttachmentTitle>
          <AttachmentProgress
            aria-label="Uploading statement-november.pdf"
            value={64}
          />
        </AttachmentContent>
        <AttachmentRemove aria-label="Cancel upload" />
      </Attachment>
      <Attachment className="w-full" state="processing">
        <AttachmentMedia>
          <FileText />
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>contract.docx</AttachmentTitle>
          <AttachmentDescription>Reading the document</AttachmentDescription>
        </AttachmentContent>
        <AttachmentRemove name="contract.docx" />
      </Attachment>
      <Attachment className="w-full" state="error">
        <AttachmentMedia>
          <FileWarning />
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>bank-export.xlsx</AttachmentTitle>
          <AttachmentDescription>
            Upload failed. Try again.
          </AttachmentDescription>
        </AttachmentContent>
        <AttachmentActions>
          <AttachmentAction aria-label="Retry bank-export.xlsx">
            <RefreshCw />
          </AttachmentAction>
          <AttachmentRemove name="bank-export.xlsx" />
        </AttachmentActions>
      </Attachment>
      <Attachment className="w-full" state="done">
        <AttachmentMedia>
          <CircleCheck />
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>id-front.png</AttachmentTitle>
          <AttachmentDescription>Uploaded · 1.8 MB</AttachmentDescription>
        </AttachmentContent>
        <AttachmentRemove name="id-front.png" />
      </Attachment>
    </div>
  );
}
