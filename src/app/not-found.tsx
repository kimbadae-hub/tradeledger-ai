import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen grid place-items-center px-6">
      <div className="card-strong p-8 max-w-md text-center">
        <div className="text-3xl mb-2">🧭</div>
        <h1 className="text-[20px] font-bold">This page is not in the journal</h1>
        <p className="text-[12.5px] text-[var(--muted)] mt-2">
          The trade or page you were looking for does not exist, or it belongs to another account.
        </p>
        <div className="flex justify-center gap-2 mt-5">
          <Link href="/dashboard" className="btn btn-primary">
            Back to dashboard
          </Link>
          <Link href="/trades" className="btn">
            Trade journal
          </Link>
        </div>
      </div>
    </div>
  );
}
