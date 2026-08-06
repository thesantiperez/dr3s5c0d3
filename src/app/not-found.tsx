import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <p className="text-sm font-medium text-accent-400">404</p>
      <h1 className="mt-2 text-2xl font-semibold text-base-50">Not found</h1>
      <p className="mt-2 text-sm text-base-400">
        That record does not exist, or it has been deleted.
      </p>
      <Link href="/" className="btn-primary mt-6">
        Back to dashboard
      </Link>
    </div>
  );
}
