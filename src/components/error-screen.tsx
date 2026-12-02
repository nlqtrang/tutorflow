export function ErrorScreen({ message }: { message: string }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-3 px-4 text-center">
      <p className="text-4xl">😕</p>
      <p className="text-lg text-slate-700">{message}</p>
    </main>
  );
}
