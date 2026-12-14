"use client";

import { useState } from "react";
import { Segmented } from "@/components/ui/Segmented";
import { EntryPage } from "@/features/entries/EntryPage";
import { EXPENSE_CATEGORIES, getExpenseMeta, SAVING_OPTION } from "@/lib/constants";
import type { Expense } from "@/types";
import { expenseApi } from "./expense.api";

type Group = "spending" | "saving";

const getKind = (item: Expense) => item.category;

/**
 * Pengeluaran terbagi dua:
 *  - Pengeluaran : belanja sehari-hari, dihitung ke anggaran bulanan.
 *  - Tabungan    : tetap mengurangi saldo, tetapi TIDAK dihitung ke anggaran.
 */
export function ExpensePage() {
  const [group, setGroup] = useState<Group>("spending");

  return (
    <div>
      <Segmented
        value={group}
        onChange={setGroup}
        className="mb-5"
        options={[
          { value: "spending", label: "Pengeluaran" },
          { value: "saving", label: "🐖 Tabungan" },
        ]}
      />

      {group === "spending" ? (
        <EntryPage<Expense>
          key="spending"
          title="Pengeluaran"
          description="Catat ke mana uangmu pergi, lengkap dengan kategori. Dihitung ke anggaran bulanan."
          addLabel="Tambah Pengeluaran"
          direction="out"
          totalLabel="Total pengeluaran bulan ini"
          kindLabel="Kategori"
          filterAllLabel="Semua kategori"
          emptyEmoji="🛍️"
          emptyTitle="Belum ada pengeluaran"
          emptyDescription="Catat pengeluaran harianmu supaya mudah dipantau dan dibandingkan dengan anggaran."
          options={EXPENSE_CATEGORIES}
          getKind={getKind}
          getMeta={getExpenseMeta}
          fetchList={(params) => expenseApi.list({ ...params, group: "spending" })}
          save={expenseApi.save}
          remove={expenseApi.remove}
        />
      ) : (
        <EntryPage<Expense>
          key="saving"
          title="Tabungan"
          description="Uang yang kamu sisihkan. Tetap mengurangi saldo, tapi tidak dihitung ke anggaran bulanan."
          addLabel="Tambah Tabungan"
          direction="out"
          totalLabel="Total tabungan bulan ini"
          kindLabel="Kategori"
          filterAllLabel="Semua"
          emptyEmoji="🐖"
          emptyTitle="Belum ada tabungan"
          emptyDescription="Catat uang yang kamu tabung bulan ini. Tabungan tidak akan mengurangi sisa anggaranmu."
          options={[SAVING_OPTION]}
          getKind={getKind}
          getMeta={getExpenseMeta}
          fetchList={(params) => expenseApi.list({ ...params, group: "saving" })}
          save={expenseApi.save}
          remove={expenseApi.remove}
        />
      )}
    </div>
  );
}