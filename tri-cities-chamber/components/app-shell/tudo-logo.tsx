import Image from "next/image";

import { cn } from "@/lib/utils";

/**
 * The Tu-Do logo. It shows the navy version in light mode and the cream
 * version in dark mode, so it stays easy to see on either background.
 * Pass a height class (e.g. "h-10"); the width follows the logo's shape.
 */
export function TudoLogo({
  className,
  alt = "",
  priority = false,
}: {
  className?: string;
  alt?: string;
  priority?: boolean;
}) {
  return (
    <>
      <Image
        src="/tudo-logo-light.png"
        alt={alt}
        width={878}
        height={1149}
        priority={priority}
        className={cn("w-auto shrink-0 dark:hidden", className)}
      />
      <Image
        src="/tudo-logo-dark.png"
        alt={alt}
        width={870}
        height={1143}
        priority={priority}
        className={cn("hidden w-auto shrink-0 dark:block", className)}
      />
    </>
  );
}
