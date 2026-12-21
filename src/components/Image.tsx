import { useEffect, useState, useRef, type ImgHTMLAttributes } from "react";
import { resolvePhoto } from "../lib/store";
export default function Image({
  src,
  ...rest
}: ImgHTMLAttributes<HTMLImageElement>) {
  const ref = useRef<HTMLImageElement>(null);
  const remote = !!src?.startsWith("image:");
  const [loaded, set] = useState({ src: "", value: "" });
  useEffect(() => {
    if (!remote || !src) return;
    let keep = true;
    const load = () =>
      resolvePhoto(src)
        .then((value) => {
          if (keep) set({ src, value });
        })
        .catch(() => {
          if (keep) set({ src, value: "" });
        });
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((o) => o.isIntersecting)) {
          observer.disconnect();
          load();
        }
      },
      { rootMargin: "400px" },
    );
    if (rest.loading === "lazy" && ref.current) observer.observe(ref.current);
    else load();
    return () => {
      keep = false;
      observer.disconnect();
    };
  }, [src, remote, rest.loading]);
  return (
    <img
      ref={ref}
      {...rest}
      src={
        !remote
          ? src
          : loaded.src === src && loaded.value
            ? loaded.value
            : undefined
      }
    />
  );
}
