export function formatTime(d: Date): string {
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

/** 「12/14(日) 18:30」 */
export function formatDateTime(d: Date): string {
  return `${d.getMonth() + 1}/${d.getDate()}(${WEEKDAYS[d.getDay()]}) ${formatTime(d)}`;
}

/** 「あと18分」「まもなく」 */
export function formatStartsIn(d: Date, now: Date): string {
  const min = Math.round((d.getTime() - now.getTime()) / 60_000);
  if (min <= 0) return 'まもなく';
  if (min < 60) return `あと${min}分`;
  return `あと${Math.floor(min / 60)}時間${min % 60}分`;
}

export function directionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}
