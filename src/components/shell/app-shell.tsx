"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, PlayCircle, FolderOpen, CalendarDays, TrendingUp,
  MessagesSquare, HelpCircle, User, Users, Palette, Settings2, Megaphone,
  BookOpen, Building2, CreditCard, LogOut, Menu, X, type LucideIcon,
} from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

/**
 * Shell compartilhado pelas três áreas (Super Admin, Mentor, Aluno).
 * Recebe a marca do tenant já resolvida pelo layout server-side — o logo e a
 * cor primária (via CSS vars) mudam por tenant sem alterar este componente.
 */

const ICONS: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard, aulas: PlayCircle, materiais: FolderOpen,
  agenda: CalendarDays, operacoes: TrendingUp, comunidade: MessagesSquare,
  duvidas: HelpCircle, perfil: User, alunos: Users, marca: Palette,
  campos: Settings2, avisos: Megaphone, conteudo: BookOpen,
  tenants: Building2, assinaturas: CreditCard,
};

export interface NavItem {
  href: string;
  label: string;
  icon: keyof typeof ICONS;
}

export function AppShell({
  brand,
  items,
  user,
  logoutAction,
  children,
}: {
  brand: { nome: string; logoUrl: string | null; areaLabel: string };
  items: NavItem[];
  user: { nome: string; fotoUrl: string | null; detalhe: string };
  logoutAction: () => Promise<void>;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 px-3">
      {items.map((item) => {
        const Icon = ICONS[item.icon] ?? LayoutDashboard;
        const active =
          item.href === pathname ||
          (item.href !== "/" &&
            item.href.split("/").length > 2 &&
            pathname.startsWith(item.href)) ||
          (pathname === item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-primary/12 text-primary"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            <Icon className="size-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const sidebarInner = (
    <>
      <div className="flex h-16 items-center gap-3 px-6">
        {brand.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={brand.logoUrl} alt={brand.nome} className="h-8 w-auto max-w-[140px] object-contain" />
        ) : (
          <span className="font-display text-lg font-bold tracking-tight">
            {brand.nome}
          </span>
        )}
      </div>
      <p className="px-6 pb-3 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
        {brand.areaLabel}
      </p>
      {nav}
      <div className="mt-auto border-t p-4">
        <div className="flex items-center gap-3">
          <Avatar>
            {user.fotoUrl && <AvatarImage src={user.fotoUrl} alt={user.nome} />}
            <AvatarFallback>{getInitials(user.nome)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user.nome}</p>
            <p className="truncate text-xs text-muted-foreground">{user.detalhe}</p>
          </div>
          <form action={logoutAction}>
            <Button variant="ghost" size="icon" title="Sair" type="submit">
              <LogOut className="size-4" />
            </Button>
          </form>
        </div>
      </div>
    </>
  );

  return (
    <div className="flex min-h-dvh">
      {/* Sidebar desktop */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r bg-card lg:flex">
        {sidebarInner}
      </aside>

      {/* Topbar + drawer mobile */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur lg:hidden">
          <Button variant="ghost" size="icon" onClick={() => setOpen(true)}>
            <Menu className="size-5" />
          </Button>
          {brand.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={brand.logoUrl} alt={brand.nome} className="h-7 w-auto max-w-[120px] object-contain" />
          ) : (
            <span className="font-display font-bold">{brand.nome}</span>
          )}
        </header>

        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
              onClick={() => setOpen(false)}
            />
            <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-card shadow-2xl">
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-3 top-3"
                onClick={() => setOpen(false)}
              >
                <X className="size-5" />
              </Button>
              {sidebarInner}
            </aside>
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
