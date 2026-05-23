import { useState } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useReadContract } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { arcTestnet } from "./wagmi";
import { shortAddr } from "./utils";

const ADDR = (import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`) || "0x0000000000000000000000000000000000000000";
const ABI = [
  { name: "pin", type: "function", stateMutability: "nonpayable", inputs: [{ name: "title", type: "string" }, { name: "content", type: "string" }, { name: "category", type: "string" }, { name: "duration", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "getActive", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "tuple[]", components: [{ name: "id", type: "uint256" }, { name: "author", type: "address" }, { name: "title", type: "string" }, { name: "content", type: "string" }, { name: "category", type: "string" }, { name: "expiresAt", type: "uint256" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "total", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const AC = "#6366f1";
const CATS = ["Announce", "Event", "Offer", "Other"];
const DURATIONS = [{ label: "1 hour", secs: 3600 }, { label: "6 hours", secs: 21600 }, { label: "1 day", secs: 86400 }, { label: "3 days", secs: 259200 }, { label: "7 days", secs: 604800 }];
const CAT_COLORS: Record<string, string> = { Announce: "#3b82f6", Event: "#f59e0b", Offer: "#22c55e", Other: "#94a3b8" };

export default function App() {
  const { isConnected } = useAccount();
  const [title, setTitle] = useState(""); const [content, setContent] = useState(""); const [category, setCategory] = useState("Announce"); const [duration, setDuration] = useState(86400);
  const [done, setDone] = useState(false);

  const { data: posts, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "getActive", query: { refetchInterval: 15000 } });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "total" });

  const { data: hash, isPending, writeContract, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });
  if (isSuccess && !done) { setDone(true); refetch(); setTitle(""); setContent(""); setTimeout(() => setDone(false), 3000); }
  const isLoading = isPending || isConfirming;

  const activeArr = (posts as any[]) ?? [];
  const now = Math.floor(Date.now() / 1000);

  return (
    <div className="min-h-screen bg-[#080b14]">
      <header className="flex items-center justify-between px-6 py-4 border-b border-white/10 sticky top-0 z-50 bg-[#080b14]/80 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <span className="text-2xl">📋</span>
          <span className="font-bold text-white text-lg">Pin<span style={{ color: AC }}>Board</span></span>
          <span className="hidden sm:block text-xs text-slate-500 bg-slate-800/60 px-2 py-0.5 rounded-full border border-slate-700">Arc Testnet</span>
        </div>
        <ConnectButton showBalance={false} chainStatus="icon" accountStatus="avatar" />
      </header>
      <main className="relative z-10 max-w-xl mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <div className="text-6xl mb-4">📋</div>
          <h1 className="text-4xl font-black text-white mb-3">Community <span style={{ color: AC }}>Board</span></h1>
          <p className="text-slate-400 text-sm">Post announcements, events, and offers to the Arc community. Posts expire automatically.</p>
          <div className="mt-3 inline-flex items-center gap-2 bg-slate-800/60 px-4 py-2 rounded-full border border-slate-700 text-slate-400 text-sm">{activeArr.length} active · {total?.toString() ?? "0"} total posts</div>
        </div>

        {!isConnected ? <div className="text-center py-6 text-slate-500">Connect wallet to post</div> : (
          <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-5 mb-6">
            <h2 className="font-bold text-white mb-4">📌 Post to Board</h2>
            <div className="flex gap-2 mb-3">{CATS.map(c => <button key={c} onClick={() => setCategory(c)} className="flex-1 py-1.5 rounded-lg text-xs font-bold border transition-all" style={category === c ? { background: CAT_COLORS[c] + "30", color: CAT_COLORS[c], borderColor: CAT_COLORS[c] + "60" } : { borderColor: "rgba(255,255,255,0.1)", color: "#64748b" }}>{c}</button>)}</div>
            <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Title *" className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm outline-none mb-2" />
            <textarea value={content} onChange={e => setContent(e.target.value)} placeholder="Content..." rows={3} className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-3 text-white text-sm outline-none resize-none mb-2" />
            <div className="flex gap-2 mb-3 flex-wrap">{DURATIONS.map(d => <button key={d.secs} onClick={() => setDuration(d.secs)} className="px-3 py-1.5 rounded-lg text-xs font-bold border transition-all" style={duration === d.secs ? { background: `${AC}30`, color: AC, borderColor: `${AC}60` } : { borderColor: "rgba(255,255,255,0.1)", color: "#64748b" }}>{d.label}</button>)}</div>
            {done ? <div className="py-3 text-center rounded-xl font-bold text-sm" style={{ background: `${AC}20`, color: AC }}>📌 Posted!</div>
              : <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "pin", args: [title, content, category, BigInt(duration)] })} disabled={isLoading || !title || !content} className="w-full py-3 rounded-xl font-bold text-sm text-white disabled:opacity-50" style={{ background: AC }}>{isLoading ? (isPending ? "Confirm..." : "Posting...") : "📌 Pin Post"}</button>}
            {error && <p className="mt-2 text-red-400 text-xs text-center">{error.message?.includes("User rejected") ? "Cancelled" : error.message?.slice(0, 80)}</p>}
          </div>
        )}

        <div className="space-y-3">
          {activeArr.map((p: any, i: number) => {
            const timeLeft = Number(p.expiresAt) - now;
            const hrs = Math.floor(timeLeft / 3600); const mins = Math.floor((timeLeft % 3600) / 60);
            return (
              <div key={i} className="bg-slate-900/60 border border-white/8 rounded-2xl p-4">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <span className="text-xs px-2 py-0.5 rounded-full mr-2 font-semibold" style={{ background: (CAT_COLORS[p.category] || "#94a3b8") + "25", color: CAT_COLORS[p.category] || "#94a3b8" }}>{p.category}</span>
                    <span className="text-white font-bold text-sm">{p.title}</span>
                  </div>
                  <span className="text-slate-500 text-xs shrink-0">{hrs > 0 ? `${hrs}h` : `${mins}m`} left</span>
                </div>
                <p className="text-slate-300 text-sm mb-2">{p.content}</p>
                <p className="text-slate-600 text-xs">by {shortAddr(p.author)}</p>
              </div>
            );
          })}
          {activeArr.length === 0 && <div className="text-center py-10 text-slate-500">Board is empty — be the first to post!</div>}
        </div>
        <footer className="mt-10 text-center text-xs text-slate-600"><p>PinBoard · <a href={`https://testnet.arcscan.app/address/${ADDR}`} target="_blank" rel="noreferrer" className="hover:text-slate-400">{ADDR.slice(0,6)}...{ADDR.slice(-4)}</a> · Chain {arcTestnet.id}</p></footer>
      </main>
    </div>
  );
}
