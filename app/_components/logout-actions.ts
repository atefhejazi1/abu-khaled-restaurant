"use server";

import { redirect } from "next/navigation";

import { signOutStaff } from "@/lib/access/staff";

export async function logoutAction(): Promise<void> {
  await signOutStaff();
  redirect("/login");
}
