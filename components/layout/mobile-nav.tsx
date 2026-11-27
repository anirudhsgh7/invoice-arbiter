"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

import { SidebarContent } from "./sidebar-content";

export function MobileNav({ version }: { version: string }) {
  const pathname = usePathname();
  const [sheet, setSheet] = useState({ pathname, open: false });
  const open = sheet.pathname === pathname ? sheet.open : false;

  function setOpen(nextOpen: boolean) {
    setSheet({ pathname, open: nextOpen });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="-ml-2 shrink-0 text-muted-foreground hover:text-foreground lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="size-5" aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="left"
        showCloseButton={false}
        className="w-[300px] max-w-[300px] border-r border-sidebar-border bg-sidebar p-0 text-sidebar-foreground motion-reduce:animate-none sm:max-w-[300px]"
      >
        <SheetHeader className="sr-only">
          <SheetTitle>Navigation</SheetTitle>
          <SheetDescription>
            Primary navigation for Invoice Arbiter.
          </SheetDescription>
        </SheetHeader>
        <SheetClose asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            className="absolute top-4 right-3 z-10 text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-foreground"
          >
            <X className="size-4" aria-hidden="true" />
            <span className="sr-only">Close navigation</span>
          </Button>
        </SheetClose>
        <SidebarContent
          version={version}
          onNavigate={() => setOpen(false)}
        />
      </SheetContent>
    </Sheet>
  );
}
