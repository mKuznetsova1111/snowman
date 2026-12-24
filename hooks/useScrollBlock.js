import {useCallback, useEffect, useRef, useState} from "react";

export default function useScrollBlock({list}) {
  const containerRef = useRef(null);
  const scrollSpeed = 0.4;
  const containerWidth = containerRef?.current?.clientWidth * (list?.length - 1);
  const [currentScroll, setCurrentScroll] = useState(0);
  const [progress, setProgress] = useState(0);

  const onScroll = (delta, behavior) => {
    const container = containerRef.current;
    const totalWidth = container.clientWidth * (list?.length - 1);

    container.scrollBy({
      left: delta,
      behavior: behavior ?? "instant",
    });

    setCurrentScroll(prev =>
      prev + delta > 0 && prev + delta < totalWidth ? prev + delta : prev + delta >= totalWidth ? totalWidth : 0,
    );
  };

  const onWheel = e => {
    const delta = e.deltaY * scrollSpeed;
    onScroll(delta);
  };

  const scrollTo = index => {
    const container = containerRef.current;
    const target = container.clientWidth * index;
    onScroll(target - currentScroll, "smooth");
  };

  useEffect(() => {
    if (!containerRef.current) return;

    setProgress((currentScroll / containerWidth) * 100);
  }, [containerRef.current, currentScroll]);

  return {
    containerRef,
    progress,
    onWheel,
    scrollTo,
  };
}
