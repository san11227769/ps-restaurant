"use client";

import { useState, type ChangeEvent } from "react";

type UploadResponse = { url: string };

function isUploadResponse(value: unknown): value is UploadResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    "url" in value &&
    typeof value.url === "string"
  );
}

export function ImageUploadInput({
  name,
  label,
  defaultValue,
}: {
  name: string;
  label: string;
  defaultValue: string;
}) {
  const [imageUrl, setImageUrl] = useState(defaultValue);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadError("");
    const formData = new FormData();
    formData.set("file", file);

    try {
      const response = await fetch("/api/staff/image", {
        method: "POST",
        body: formData,
      });
      const result: unknown = await response.json();
      if (!response.ok || !isUploadResponse(result)) {
        const message =
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "The image could not be uploaded.";
        throw new Error(message);
      }
      setImageUrl(result.url);
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "The image could not be uploaded.",
      );
    } finally {
      setUploading(false);
      input.value = "";
    }
  }

  return (
    <div className="landing-editor-image-field">
      <label className="landing-editor-field">
        {label} image URL or public path
        <input
          autoComplete="url"
          name={name}
          onChange={(event) => setImageUrl(event.currentTarget.value)}
          placeholder="https://… or /uploads/…"
          type="text"
          value={imageUrl}
        />
      </label>
      <label className="landing-editor-upload">
        Upload image
        <input
          accept="image/jpeg,image/png,image/webp"
          disabled={uploading}
          onChange={handleUpload}
          type="file"
        />
        <span>{uploading ? "Uploading…" : "JPEG, PNG, or WebP · up to 6 MB"}</span>
      </label>
      {uploadError ? <p className="landing-editor-error" role="alert">{uploadError}</p> : null}
      {imageUrl ? (
        <div className="landing-editor-preview">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt={`${label} preview`} src={imageUrl} />
        </div>
      ) : null}
    </div>
  );
}
