import { useEffect, useState } from "react";

/** 返回当前时间（小时，浮点，0-24），每秒刷新 */
export function useNow(): number {
  const [now, setNow] = useState(() => currentHours());

  useEffect(() => {
    const id = window.setInterval(() => setNow(currentHours()), 1000);
    return () => window.clearInterval(id);
  }, []);

  return now;
}

function currentHours(): number {
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
}
