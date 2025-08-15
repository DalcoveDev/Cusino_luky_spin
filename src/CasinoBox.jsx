import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Coins, Info, Plus, Minus, Star, Sun, Moon } from "lucide-react";

const SYMBOLS = [
  { icon: "🍒", name: "cherry", weight: 4, payout3: 8, payout2: 2 },
  { icon: "🍋", name: "lemon", weight: 4, payout3: 6, payout2: 2 },
  { icon: "🍇", name: "grape", weight: 3, payout3: 10, payout2: 3 },
  { icon: "🔔", name: "bell", weight: 3, payout3: 12, payout2: 4 },
  { icon: "⭐", name: "star", weight: 2, payout3: 15, payout2: 5 },
  { icon: "7️⃣", name: "seven", weight: 1, payout3: 25, payout2: 8 },
];

function weightedPick(pool, favorLoss = false) {
  const modifiedPool = pool.map(s =>
    favorLoss && s.payout3 > 10 ? { ...s, weight: s.weight / 2 } : s
  );
  const total = modifiedPool.reduce((a, s) => a + s.weight, 0);
  let r = Math.random() * total;
  for (const s of modifiedPool) if ((r -= s.weight) <= 0) return s;
  return modifiedPool[0];
}

function evaluatePayout(result, bet) {
  const [a, b, c] = result;
  if (a.name === b.name && b.name === c.name) return bet * a.payout3;
  if (a.name === b.name || b.name === c.name)
    return bet * (a.name === b.name ? a.payout2 : b.payout2);
  return 0;
}

export default function CasinoBox() {
  const [balance, setBalance] = useState(1000);
  const [bet, setBet] = useState(50);
  const [spinning, setSpinning] = useState(false);
  const [reels, setReels] = useState([SYMBOLS[0], SYMBOLS[1], SYMBOLS[2]]);
  const [lastWin, setLastWin] = useState(0);
  const [spinHistory, setSpinHistory] = useState([]);
  const [celebrate, setCelebrate] = useState(false);
  const [jokerLaugh, setJokerLaugh] = useState(false);
  const [showRules, setShowRules] = useState(true);
  const [showStats, setShowStats] = useState(false);
  const [darkMode, setDarkMode] = useState(true);

  const canSpin = !spinning && bet > 0 && balance >= bet;

  function adjustBet(delta) {
    setBet((b) => Math.max(1, Math.min(balance, b + delta)));
  }

  useEffect(() => {
    if (celebrate) {
      const audio = new Audio("/win-sound.mp3");
      audio.play();
      const timeout = setTimeout(() => setCelebrate(false), 1500);
      return () => clearTimeout(timeout);
    }
  }, [celebrate]);

  useEffect(() => {
    if (jokerLaugh) {
      const audio = new Audio("/joker-laugh.mp3");
      audio.play();
      const timeout = setTimeout(() => setJokerLaugh(false), 1500);
      return () => clearTimeout(timeout);
    }
  }, [jokerLaugh]);

  async function spin() {
    if (!canSpin) return;
    setSpinning(true);
    setLastWin(0);
    setBalance((b) => b - bet);

    const favorLoss = balance < 200 || Math.random() < 0.8;
    const steps = 16;

    for (let i = 0; i < steps; i++) {
      setReels([
        weightedPick(SYMBOLS, favorLoss),
        weightedPick(SYMBOLS, favorLoss),
        weightedPick(SYMBOLS, favorLoss),
      ]);
      await new Promise((r) => setTimeout(r, 50 + i * 5));
    }

    const final = [
      weightedPick(SYMBOLS, favorLoss),
      weightedPick(SYMBOLS, favorLoss),
      weightedPick(SYMBOLS, favorLoss),
    ];
    setReels(final);

    let payout = evaluatePayout(final, bet);
    const maxWin = bet * 10;
    if (payout > maxWin) payout = maxWin;

    if (payout > 0) setCelebrate(true);
    else setJokerLaugh(true);

    setLastWin(payout);
    if (payout > 0) setBalance((b) => b + payout);
    setSpinHistory((h) => [{ reels: final, win: payout }, ...h].slice(0, 10));
    setSpinning(false);
  }

  function reset() {
    setBalance(1000);
    setBet(50);
    setLastWin(0);
    setSpinHistory([]);
    setShowRules(true);
  }

  const payoutTable = useMemo(
    () =>
      SYMBOLS.map((s) => (
        <tr key={s.name} className="text-xs">
          <td className="px-2 py-1">{s.icon}</td>
          <td className="px-2 py-1">{s.payout2}x (2)</td>
          <td className="px-2 py-1">{s.payout3}x (3)</td>
        </tr>
      )),
    []
  );

  if (showRules) {
    return (
      <div
        className={`max-w-md w-full rounded-2xl p-6 ${
          darkMode ? "bg-neutral-900 text-white" : "bg-neutral-100 text-black"
        }`}
      >
        <div className="flex items-center gap-2 mb-4">
          <Info className="size-6 text-emerald-400" />
          <h2 className="text-lg font-semibold">Game Rules & Tips</h2>
        </div>
        <ul className="list-disc list-inside space-y-2 text-sm text-neutral-300">
          <li>Match 3 symbols to win big.</li>
          <li>Match 2 adjacent symbols for smaller payouts.</li>
          <li>High-value symbols like <span className="text-yellow-400">7️⃣</span> give jackpots.</li>
          <li>Adjust bets according to balance.</li>
          <li>The house has a slight advantage to prevent huge wins.</li>
        </ul>
        <button
          onClick={() => setShowRules(false)}
          className="mt-6 w-full px-4 py-2 rounded-xl bg-emerald-500 text-black font-semibold hover:bg-emerald-400 transition"
        >
          Start Game
        </button>
      </div>
    );
  }

  return (
    <div
      className={`w-full max-w-md space-y-4 relative ${
        darkMode ? "text-white" : "text-black"
      }`}
    >
      <div className="flex justify-end mb-2">
        <button
          onClick={() => setDarkMode((d) => !d)}
          className="p-2 rounded-full border border-neutral-700 hover:bg-neutral-700/30"
          aria-label="Toggle dark mode"
        >
          {darkMode ? <Sun className="size-5" /> : <Moon className="size-5" />}
        </button>
      </div>

      <AnimatePresence>
        {celebrate && (
          <motion.div
            className="absolute inset-0 bg-yellow-300/30 rounded-2xl z-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
        )}
        {jokerLaugh && (
          <motion.div
            className="absolute inset-0 bg-red-400/20 rounded-2xl z-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
        )}
      </AnimatePresence>

      <div
        className={`relative rounded-2xl p-1 shadow-lg overflow-hidden ${
          darkMode ? "bg-gradient-to-b from-emerald-500/20 via-zinc-900 to-zinc-950" : "bg-gradient-to-b from-emerald-200/20 via-gray-200 to-gray-300"
        }`}
      >
        <div className={`rounded-2xl p-5 relative ${darkMode ? "bg-neutral-900" : "bg-neutral-100"}`}>
          {/* Coin celebration */}
          {celebrate &&
            Array.from({ length: 20 }).map((_, i) => (
              <motion.div
                key={i}
                className="absolute text-yellow-400 text-2xl"
                style={{ left: `${Math.random() * 80}%`, top: "0%" }}
                initial={{ y: 0, scale: 0 }}
                animate={{ y: "150%", rotate: 360, scale: 1 }}
                transition={{ duration: 1 + Math.random(), ease: "easeOut", delay: i * 0.05 }}
              >
                💰
              </motion.div>
            ))}

          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="size-9 grid place-items-center rounded-xl bg-emerald-500/20 ring-1 ring-emerald-400/40">
                <Coins className="size-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold tracking-tight">Lucky Spin</h2>
                <p className="text-xs text-neutral-400">Realistic slot machine</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-5">
            {reels.map((sym, idx) => (
              <div
                key={idx}
                className={`relative rounded-xl ${
                  darkMode ? "bg-neutral-900/70 border border-neutral-800" : "bg-neutral-200/70 border border-neutral-300"
                } overflow-hidden`}
              >
                <motion.div
                  key={sym.icon + idx + spinning}
                  initial={{ y: -40, opacity: 0, rotate: -20 }}
                  animate={{ y: 0, opacity: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 300, damping: 25 }}
                  className="h-28 grid place-items-center text-6xl select-none"
                  aria-label={sym.name}
                >
                  {sym.icon}
                </motion.div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between mb-3">
            <div className="space-y-1">
              <div className="text-xs text-neutral-400">Balance</div>
              <div className="text-2xl font-bold tabular-nums">{balance}</div>
            </div>
            <div className="space-y-1">
              <div className="text-xs text-neutral-400">Bet</div>
              <div className="flex items-center gap-2 mt-1">
                <button
                  onClick={() => adjustBet(-10)}
                  className="size-8 grid place-items-center rounded-lg border border-neutral-800 hover:bg-neutral-800 active:scale-95"
                  disabled={spinning}
                  aria-label="Decrease bet"
                >
                  <Minus className="size-4" />
                </button>
                <div className="text-xl font-semibold tabular-nums w-16 text-center">{bet}</div>
                <button
                  onClick={() => adjustBet(10)}
                  className="size-8 grid place-items-center rounded-lg border border-neutral-800 hover:bg-neutral-800 active:scale-95"
                  disabled={spinning}
                  aria-label="Increase bet"
                >
                  <Plus className="size-4" />
                </button>
              </div>
            </div>
            <button
              onClick={spin}
              disabled={!canSpin}
              className={`px-5 py-2.5 rounded-2xl font-semibold transition active:scale-[.98] ${
                canSpin
                  ? "bg-emerald-500 text-black hover:bg-emerald-400"
                  : "bg-neutral-800 text-neutral-400 cursor-not-allowed"
              }`}
              aria-label="Spin reels"
            >
              {spinning ? "Spinning..." : "Spin"}
            </button>
          </div>

          {lastWin > 0 && (
            <motion.div
              className="text-emerald-400 font-semibold text-lg text-center animate-pulse"
              aria-live="polite"
            >
              {lastWin >= bet * 10 ? "🎉 JACKPOT! 🎉" : `You won: ${lastWin}`}
            </motion.div>
          )}

          {/* Payout Table */}
          <div className="mt-4 overflow-x-auto">
            <table className={`w-full text-left border-collapse ${darkMode ? "text-neutral-300" : "text-neutral-700"}`}>
              <thead>
                <tr className="text-xs border-b border-neutral-600">
                  <th className="px-2 py-1">Symbol</th>
                  <th className="px-2 py-1">2 Match</th>
                  <th className="px-2 py-1">3 Match</th>
                </tr>
              </thead>
              <tbody>{payoutTable}</tbody>
            </table>
          </div>

          {showStats && (
            <div className="mt-4 p-3 rounded-xl bg-neutral-800/60 border border-neutral-700 max-h-40 overflow-y-auto">
              <h3 className="text-sm font-semibold mb-2">Recent Spins</h3>
              <ul className="text-xs text-neutral-300 space-y-1">
                {spinHistory.length === 0 && <li>No spins yet</li>}
                {spinHistory.map((h, i) => (
                  <li key={i} className="flex justify-between">
                    <span>{h.reels.map((r) => r.icon).join(" ")}</span>
                    <span className={`font-semibold ${h.win > 0 ? "text-emerald-400" : "text-neutral-400"}`}>{h.win}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
