"use client";

import CreatableSelect from "react-select/creatable";
import { useEffect, useState } from "react";

const CustomCreatableSelect = (props: any) => {
  const { controlHeight, ...selectProps } = props;
  const [menuPortalTarget, setMenuPortalTarget] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setMenuPortalTarget(document.body);
  }, []);

  const customStyles = {
    control: (base: any) => ({
      ...base,
      minHeight: controlHeight ?? base.minHeight,
    }),
    menu: (base: any) => ({
      ...base,
      border: "1px solid var(--border)",
      zIndex: 100,
      pointerEvents: "auto",
    }),
    menuPortal: (base: any) => ({
      ...base,
      zIndex: 100,
      pointerEvents: "auto",
    }),
    multiValueRemove: (base: any) => ({
      ...base,
      color: "var(--destructive)",
      ":hover": {
        backgroundColor: "var(--destructive)",
        color: "var(--destructive-foreground)",
      },
    }),
    menuList: (base: any) => ({
      ...base,
      maxHeight: 240,
    }),
  };

  return (
    <CreatableSelect
      {...selectProps}
      classNamePrefix="expense-select"
      menuPortalTarget={menuPortalTarget}
      menuPosition="fixed"
      styles={customStyles}
      theme={(baseTheme) => ({
        ...baseTheme,
        borderRadius: 8,
        colors: {
          ...baseTheme.colors,
          primary: "var(--ring)",
          primary75: "var(--ring)",
          primary50: "var(--accent)",
          primary25: "var(--muted)",
          neutral0: "var(--popover)",
          neutral5: "var(--muted)",
          neutral10: "var(--muted)",
          neutral20: "var(--border)",
          neutral30: "var(--ring)",
          neutral40: "var(--muted-foreground)",
          neutral50: "var(--muted-foreground)",
          neutral60: "var(--muted-foreground)",
          neutral80: "var(--foreground)",
          neutral90: "var(--foreground)",
        },
      })}
    />
  );
};

export default CustomCreatableSelect;
