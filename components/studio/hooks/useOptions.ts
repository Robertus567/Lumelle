"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { addOption, deleteOption } from "@/lib/actions/studio";
import type { OptionKind } from "@/lib/options";
import { useToast } from "@/components/ui";

export type Opt = { name: string; custom?: boolean; saved?: boolean };

/** Daftar pilihan (kategori/satuan) yang bisa ditambah & dihapus pengguna, tersimpan per akun toko. */
export function useOptions(kind: OptionKind, initial: Opt[]) {
  const [options, setOptions] = useState<Opt[]>(initial);
  const toast = useToast();
  const router = useRouter();
  const onAdd = async (name: string) => {
    const r = await addOption(kind, name);
    if (!r.ok) {
      toast(r.error, "bad");
      return null;
    }
    setOptions((o) => (o.some((x) => x.name === r.name) ? o.map((x) => (x.name === r.name ? { ...x, custom: true, saved: true } : x)) : [...o, { name: r.name, custom: true, saved: true }]));
    toast(`"${r.name}" ditambahkan ke daftar`);
    router.refresh();
    return r.name;
  };
  const onDelete = async (name: string) => {
    const r = await deleteOption(kind, name);
    if (!r.ok) {
      toast(r.error, "bad");
      return false;
    }
    setOptions((o) => o.filter((x) => x.name !== name));
    toast(`"${name}" dihapus dari daftar`);
    router.refresh();
    return true;
  };
  return { options, onAdd, onDelete };
}
