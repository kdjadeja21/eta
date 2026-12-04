"use client";

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { ChipPicker } from "./chip-picker";
import { TagsPicker } from "./tags-picker";
import { getSheetHeightCap, useVisualViewportHeight } from "./use-visual-viewport-height";

interface MoreDetailsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: string;
  subcategory: string;
  tags: string[];
  categoryOptions: string[];
  subcategoryOptions: string[];
  tagOptions: string[];
  onCategoryChange: (value: string) => void;
  onSubcategoryChange: (value: string) => void;
  onTagsChange: (value: string[]) => void;
}

export function MoreDetailsSheet({
  open,
  onOpenChange,
  category,
  subcategory,
  tags,
  categoryOptions,
  subcategoryOptions,
  tagOptions,
  onCategoryChange,
  onSubcategoryChange,
  onTagsChange,
}: MoreDetailsSheetProps) {
  const viewportHeight = useVisualViewportHeight(open);
  const heightCap = getSheetHeightCap(viewportHeight, 88);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        style={{ maxHeight: heightCap }}
        onOpenAutoFocus={(event) => event.preventDefault()}
        className="gap-0 p-0 pb-[env(safe-area-inset-bottom)]"
      >
        <SheetHeader className="shrink-0 border-b px-5 pb-4 pt-5">
          <SheetTitle>More details</SheetTitle>
          <SheetDescription className="sr-only">
            Optional category, subcategory and tags.
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <section className="space-y-2">
            <h3 className="text-sm font-medium">Category</h3>
            <ChipPicker
              label="Category"
              value={category}
              options={categoryOptions}
              onChange={onCategoryChange}
              allowClear
              maxVisible={6}
            />
          </section>
          {category && (
            <section className="space-y-2">
              <h3 className="text-sm font-medium">Subcategory</h3>
              <ChipPicker
                label="Subcategory"
                value={subcategory}
                options={subcategoryOptions}
                onChange={onSubcategoryChange}
                allowClear
                maxVisible={6}
              />
            </section>
          )}
          <section className="space-y-2">
            <h3 className="text-sm font-medium">Tags</h3>
            <TagsPicker value={tags} options={tagOptions} onChange={onTagsChange} />
          </section>
        </div>
        <div className="shrink-0 border-t px-5 py-4">
          <Button className="h-12 w-full text-base" onClick={() => onOpenChange(false)}>
            Done
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
