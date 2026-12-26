import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { getTrackedOrder } from "@/lib/orders/track";

import { LiveOrder } from "./_components/live-order";

export default function TrackPage(props: PageProps<"/track/[token]">) {
  return (
    <main className="mx-auto w-full max-w-screen-sm flex-1 px-4 py-6">
      <Suspense fallback={<div aria-busy="true" className="h-40" />}>
        <TrackedOrder params={props.params} />
      </Suspense>
    </main>
  );
}

async function TrackedOrder({ params }: { params: Promise<{ token: string }> }) {
  await connection(); // read at request time, never cached
  const { token } = await params;

  let view;
  try {
    view = await getTrackedOrder(token);
  } catch {
    return <p role="alert" className="text-danger-dark">حدث خطأ. حاول مرة أخرى.</p>;
  }
  if (!view) notFound();

  return <LiveOrder token={token} initial={view} />;
}
