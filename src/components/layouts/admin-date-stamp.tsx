import { connection } from "next/server";

export async function AdminDateStamp({ timeZone }: { timeZone: string }) {
  await connection();
  const date = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "long",
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
    .format(new Date())
    .toUpperCase();

  return <p>{date}</p>;
}
