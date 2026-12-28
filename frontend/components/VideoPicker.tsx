"use client";

import { useState } from "react";
import Icon from "./Icon";

// File box for the homework video: click or drag a file onto it. Once chosen,
// it shows the file's name and size with a button to remove it.
export default function VideoPicker({
  file,
  onChange,
  disabled,
  labels,
}: {
  file: File | null;
  onChange: (file: File | null) => void;
  disabled: boolean;
  labels: {
    drop: string;
    browse: string;
    formats: string;
    remove: string;
    privacy: string;
  };
}) {
  const [dragging, setDragging] = useState(false);

  return (
    <div>
      {file ? (
        <div className="flex items-center gap-3 rounded-xl border border-[#B9DCE3] bg-[#F4FAFB] p-4">
          <span className="w-10 h-10 shrink-0 rounded-lg bg-[#CFF1F5] flex items-center justify-center text-[#262671]">
            <Icon name="video" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{file.name}</span>
            <span className="block text-xs text-[#51607F]">
              {file.size < 1024 * 1024
                ? `${Math.max(1, Math.round(file.size / 1024))} KB`
                : `${(file.size / (1024 * 1024)).toFixed(1)} MB`}
            </span>
          </span>
          <button
            type="button"
            onClick={() => onChange(null)}
            disabled={disabled}
            aria-label={`${labels.remove}: ${file.name}`}
            className="shrink-0 rounded-lg border border-[#D3E6EA] bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            {labels.remove}
          </button>
        </div>
      ) : (
        <label
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={(event) => {
            // Moving over the box's own contents is not leaving it.
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setDragging(false);
            }
          }}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            if (!disabled) onChange(event.dataTransfer.files[0] ?? null);
          }}
          className={`flex flex-col items-center text-center rounded-xl border-2 border-dashed px-4 py-7 transition focus-within:border-[#262671] hover:border-[#262671] ${
            dragging ? "border-[#262671] bg-[#CFF1F5]" : "border-[#B9DCE3] bg-[#F4FAFB]"
          } ${disabled ? "opacity-60" : "cursor-pointer"}`}
        >
          <span className="w-11 h-11 rounded-full bg-[#CFF1F5] flex items-center justify-center text-[#262671]">
            <Icon name="video" />
          </span>
          <span className="mt-3 text-sm">
            {labels.drop}{" "}
            <span className="font-semibold text-[#262671] underline">{labels.browse}</span>
          </span>
          <span className="mt-1 text-xs text-[#51607F]">{labels.formats}</span>
          {/* Hidden from view but still reachable with the keyboard. */}
          <input
            id="homework-video"
            type="file"
            accept=".mp4,.mov,.webm,.3gp,video/mp4,video/quicktime,video/webm,video/3gpp"
            disabled={disabled}
            onChange={(event) => onChange(event.target.files?.[0] ?? null)}
            className="sr-only"
          />
        </label>
      )}
      <p className="flex gap-2 mt-3 rounded-lg bg-[#F0F8FA] px-3 py-2 text-xs leading-5 text-[#51607F]">
        <span aria-hidden="true">ⓘ</span>
        {labels.privacy}
      </p>
    </div>
  );
}
