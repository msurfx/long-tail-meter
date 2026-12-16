/* How past top picks did since they were called, in USD and against holding SOL. */
import { History } from "lucide-react";
import type { TrackRecord as TR } from "@/lib/trackRecord";
import { pct, usd } from "@/lib/format";
import { Card, CardTitle, Change, TokenImg } from "@/components/ui";

export default function TrackRecord({ record }: { record: TR }) {
  const calls = record.calls.slice(0, 15);
  return (
    <Card fill="#ffd166" id="track-record" data-only="markets">
      <CardTitle
        icon={History}
        sub={
          record.since
            ? `Every day's top picks are saved with their price at the call, then priced against now. Tracking since ${record.since}.`
            : "Every day's top picks are saved with their price at the call, then priced against now. The first calls are being recorded."
        }
      >
        Top picks track record
      </CardTitle>
      <div className="grid grid-cols-3 gap-3 mb-4">
        {[
          { label: "Hit rate", value: record.hitRate != null ? `${Math.round(record.hitRate * 100)}%` : "–", note: "calls up after 1 day or more" },
          { label: "Average return", value: pct(record.avg), note: "since the call" },
          { label: "Against SOL", value: pct(record.avgVsSol), note: "vs just holding SOL" },
        ].map((m) => (
          <div key={m.label} className="rounded-xl border border-white/10 bg-white/5 p-3">
            <div className="text-[11px] uppercase tracking-wider text-white/50">{m.label}</div>
            <div className="mono text-xl mt-1">{m.value}</div>
            <div className="text-[11px] text-white/50">{m.note}</div>
          </div>
        ))}
      </div>
      {calls.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-white/40 text-left">
                <th className="py-1 font-normal">Called</th><th className="font-normal">Coin</th><th className="font-normal hidden sm:table-cell">Call</th>
                <th className="font-normal text-right">Entry</th><th className="font-normal text-right">Now</th><th className="font-normal text-right">Return</th><th className="font-normal text-right hidden sm:table-cell">vs SOL</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {calls.map((c) => (
                <tr key={`${c.date}-${c.coinId}`}>
                  <td className="py-1.5 mono text-xs text-white/60 whitespace-nowrap">{c.date.slice(5)}</td>
                  <td><span className="flex items-center gap-2"><TokenImg src={c.image} symbol={c.symbol} size={20} href={`/coin/${c.coinId}`} /><b>{c.symbol}</b><span className="text-white/40 mono text-xs">{c.conviction}</span></span></td>
                  <td className="hidden sm:table-cell text-xs text-white/70">{c.call}</td>
                  <td className="text-right mono text-xs">{usd(c.price, 3)}</td>
                  <td className="text-right mono text-xs">{usd(c.now, 3)}</td>
                  <td className="text-right mono text-xs">{c.days < 1 ? <span className="text-white/40">today</span> : <Change v={c.change} />}</td>
                  <td className="text-right mono text-xs hidden sm:table-cell">{c.days < 1 ? "" : <Change v={c.vsSol} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-white/60">No saved calls yet. The first snapshot is taken at 08:05 UTC.</p>
      )}
      <p className="mt-3 text-[11px] text-white/40">
        Calls are saved once a day by a public GitHub job, so nothing can be edited after the fact. <a href={record.source} target="_blank" rel="noreferrer" className="underline">See the raw record</a>. Not financial advice.
      </p>
    </Card>
  );
}
