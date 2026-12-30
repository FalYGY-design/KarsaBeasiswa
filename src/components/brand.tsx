import Link from "next/link";

export function Brand({
  href = "/",
  label = "KarsaBeasiswa, beranda",
}: {
  href?: string;
  label?: string;
}) {
  return (
    <Link className="brand" href={href} aria-label={label}>
      KarsaBeasiswa
    </Link>
  );
}
