import { useEffect, useState } from "react";
import { skillService } from "../services";

let cache = null;

export default function useCategories() {
  const [categories, setCategories] = useState(cache || []);
  useEffect(() => {
    if (cache) return;
    skillService.categories().then((d) => {
      cache = d.categories;
      setCategories(d.categories);
    }).catch(() => {});
  }, []);
  return categories;
}
