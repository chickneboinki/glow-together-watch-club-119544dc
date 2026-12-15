export type GuideProgram = {
  id: string;
  channelId: string;
  title: string;
  subtitle: string;
  description: string;
  start: number;
  end: number;
  image: string;
  rating: string;
  episode: string;
  badges: string[];
};
export type ChannelSchedule = { channelId: string; logo: string; programs: GuideProgram[]; source: string };
export type GuideData = { schedules: ChannelSchedule[]; updatedAt: number; unavailableSources: string[] };

export function xmltvTime(value: string): number {
  const match = value.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})\s*([+-])(\d{2})(\d{2})$/);
  if (!match) return NaN;
  const [, year, month, day, hour, minute, second, sign, offsetHour, offsetMinute] = match;
  const offset = (Number(offsetHour) * 60 + Number(offsetMinute)) * (sign === "-" ? -1 : 1);
  return Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute) - offset, Number(second));
}

export function currentProgram(programs: GuideProgram[], now: number): GuideProgram | undefined {
  return programs.find(program => program.start <= now && program.end > now);
}
export function nextProgram(programs: GuideProgram[], now: number): GuideProgram | undefined {
  return programs.find(program => program.start > now);
}
export function programProgress(program: GuideProgram, now: number): number {
  return Math.max(0, Math.min(100, (now - program.start) / (program.end - program.start) * 100));
}
export function minutesRemaining(program: GuideProgram, now: number): number {
  return Math.max(0, Math.ceil((program.end - now) / 60_000));
}
export function guideTime(time: number): string {
  return new Date(time).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}