import {useInView} from "react-intersection-observer";
import {useState, useEffect} from "react";

export default function AppearSensor({onChange, children, useWrapper = false, ...rest}) {
  const [hasBeenVisible, setHasBeenVisible] = useState(false);

  const {ref, inView} = useInView({
    triggerOnce: false,
    threshold: 0,
    ...rest,
  });

  useEffect(() => {
    if (inView) {
      setHasBeenVisible(true);
    }
  }, [inView]);

  useEffect(() => {
    onChange?.(inView);
  }, [inView, onChange]);

  if (useWrapper) {
    return (
      <div ref={ref}>
        {children({
          isVisible: inView,
          hasBeenVisible,
        })}
      </div>
    );
  }

  return children({
    ref,
    isVisible: inView,
    hasBeenVisible,
  });
}
