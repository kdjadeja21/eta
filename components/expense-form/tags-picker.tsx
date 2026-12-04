"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Chip } from "./chip";

interface TagsPickerProps {
  value: string[];
  options: string[];
  onChange: (value: string[]) => void;
}

export function TagsPicker({ value, options, onChange }: TagsPickerProps) {
  const [draft, setDraft] = useState("");

  const toggle = (tag: string) =>
    onChange(value.includes(tag) ? value.filter((t) => t !== tag) : [...value, tag]);

  const addDraft = () => {
    const tag = draft.trim();
    if (!tag) return;
    if (!value.includes(tag)) onChange([...value, tag]);
    setDraft("");
  };

  const suggestions = options.filter((option) => !value.includes(option)).slice(0, 8);

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a tag"
          className="h-12 text-base"
          enterKeyHint="done"
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              addDraft();
            }
          }}
        />
        <Chip onClick={addDraft} aria-label="Add tag" className="h-12 w-12 px-0">
          <Plus className="size-4" />
        </Chip>
      </div>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((tag) => (
            <Chip key={tag} selected onClick={() => toggle(tag)}>
              {tag}
              <X className="size-3.5" />
            </Chip>
          ))}
        </div>
      )}
      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {suggestions.map((tag) => (
            <Chip key={tag} onClick={() => toggle(tag)}>
              {tag}
            </Chip>
          ))}
        </div>
      )}
    </div>
  );
}
