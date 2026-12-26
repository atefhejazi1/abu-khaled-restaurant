import { CheckoutForm } from "./_components/checkout-form";

export default function CheckoutPage() {
  return (
    <main className="mx-auto w-full max-w-screen-sm flex-1 px-4 py-6">
      <h1 className="mb-4 text-start text-3xl font-bold">إتمام الطلب</h1>
      <CheckoutForm />
    </main>
  );
}
