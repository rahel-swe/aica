import { cn } from '@/lib/utils';

export default function AppLogo({
  className,
  logoClassName,
  nameClassName,
}: {
  className?: string;
  logoClassName?: string;
  nameClassName?: string;
}) {
  return (
    <span
      dir="ltr"
      className={cn(
        'inline-flex items-center gap-1 font-bold text-3xl tracking-tighter',
        className
      )}
    >
      <img
        src="/spark.svg"
        alt=""
        width={40}
        height={40}
        className={cn('size-10', logoClassName)}
      />
      <span className={nameClassName}>Aica</span>
    </span>
  );
}
