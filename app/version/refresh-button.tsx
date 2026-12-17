"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function RefreshButton() {
  const [refreshing, setRefreshing] = useState(false);

  return (
    <Button
      variant="outline"
      size="icon"
      aria-label="Refresh version"
      title="Refresh"
      disabled={refreshing}
      onClick={() => {
        setRefreshing(true);
        window.location.reload();
      }}
    >
      <RefreshCw className={refreshing ? "animate-spin" : undefined} />
    </Button>
  );
}
