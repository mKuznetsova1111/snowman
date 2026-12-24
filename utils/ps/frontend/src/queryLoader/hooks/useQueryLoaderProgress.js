import {useEffect, useState} from "react";
import {QueryLoader} from "../src/QueryLoader";

export function useQueryLoaderProgress(key) {
  const [progress, setProgress] = useState(() => QueryLoader.instance.getProgress(key));

  useEffect(() => QueryLoader.instance.subscribe(key, setProgress), [key]);

  return progress;
}
