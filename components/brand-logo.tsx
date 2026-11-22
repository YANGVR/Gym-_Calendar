import { cn } from "@/lib/utils";

type BrandLogoProps = {
  brand: string;
  /** 로고 이미지 주소. 없으면 브랜드 이름의 첫 글자를 보여준다. */
  src?: string;
  className?: string;
};

export function BrandLogo({ brand, src, className }: BrandLogoProps) {
  if (src) {
    return (
      <div className={cn("overflow-hidden rounded-md", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={`${brand} 로고`} className="size-full object-cover" />
      </div>
    );
  }
  return (
    <div
      role="img"
      aria-label={`${brand} 로고 자리표시`}
      className={cn("grid place-items-center rounded-md bg-muted text-sm font-bold text-muted-foreground", className)}
    >
      {brand.slice(0, 2).toUpperCase()}
    </div>
  );
}
