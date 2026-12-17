import React from 'react';
import { Award, Flame, RefreshCw, Trophy } from 'lucide-react';
import { Lang } from '../courtRules';
import { LeaderboardEntry, getRankTierLabel } from '../shared/catalog';

interface LeaderboardViewProps {
  lang: Lang;
  entries: LeaderboardEntry[];
  loading: boolean;
  sortBy: 'rating' | 'wins' | 'smashes';
  currentPlayerId: string;
  onChangeSort: (sort: 'rating' | 'wins' | 'smashes') => void;
  onRefresh: () => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  lang,
  entries,
  loading,
  sortBy,
  currentPlayerId,
  onChangeSort,
  onRefresh,
}) => {
  const copy =
    lang === 'bn'
      ? {
          title: 'গ্লোবাল লিডারবোর্ড',
          sub: 'অনলাইন PvP র‍্যাঙ্কিং, জয় এবং পাওয়ার স্ম্যাশ তালিকা',
          sortRating: 'ELO রেটিং',
          sortWins: 'সর্বোচ্চ জয়',
          sortSmashes: 'পাওয়ার স্ম্যাশ',
          empty: 'এখনো কোনো র‍্যাঙ্কড রেকর্ড নেই। প্রথম ম্যাচ খেলে তালিকায় নাম তুলুন!',
          playerCol: 'খেলোয়াড়',
          tierCol: 'র‍্যাঙ্ক টায়ার',
          recordCol: 'জয় / পরাজয়',
          smashCol: 'স্ম্যাশ',
          eloCol: 'ELO',
        }
      : {
          title: 'SEASON RANKINGS',
          sub: 'Live online PvP rankings across ELO rating, victories, and power smashes',
          sortRating: 'ELO Rating',
          sortWins: 'Most Wins',
          sortSmashes: 'Power Smashes',
          empty: 'No ranked player records yet. Play a match to claim #1!',
          playerCol: 'Player',
          tierCol: 'Rank Tier',
          recordCol: 'W / L (Win%)',
          smashCol: 'Smashes',
          eloCol: 'ELO',
        };

  return (
    <div className="h-full min-h-0 bg-[#0a1324]/85 border border-white/10 rounded-xl p-5 flex flex-col gap-4 backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-3 shrink-0">
        <div>
          <h2 className="text-lg font-extrabold font-display text-white flex items-center gap-2 tracking-wide">
            <Trophy className="w-5 h-5 text-amber-400" />
            <span>{copy.title}</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">{copy.sub}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex bg-[#070d19] p-1 rounded-lg border border-white/10">
            {(
              [
                { id: 'rating', label: copy.sortRating },
                { id: 'wins', label: copy.sortWins },
                { id: 'smashes', label: copy.sortSmashes },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onChangeSort(s.id)}
                className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${
                  sortBy === s.id ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onRefresh}
            aria-label="Refresh leaderboard"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-sm text-slate-400">{copy.empty}</div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto pr-1">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-[#0a1324]">
              <tr className="border-b border-white/10 text-[11px] font-bold uppercase text-slate-400">
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">{copy.playerCol}</th>
                <th className="py-2.5 px-3">{copy.tierCol}</th>
                <th className="py-2.5 px-3">{copy.recordCol}</th>
                <th className="py-2.5 px-3">{copy.smashCol}</th>
                <th className="py-2.5 px-3 text-right">{copy.eloCol}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8 text-sm">
              {entries.map((row, idx) => {
                const isMe = row.playerId === currentPlayerId;
                const winRate =
                  row.matchesPlayed > 0 ? Math.round((row.wins / row.matchesPlayed) * 100) : 0;
                return (
                  <tr
                    key={row.playerId}
                    className={isMe ? 'bg-emerald-500/12' : 'hover:bg-white/[0.03]'}
                  >
                    <td className="py-2.5 px-3 font-mono-num font-extrabold">
                      {idx === 0 ? (
                        <span className="text-amber-400 inline-flex items-center gap-1">
                          <Award className="w-4 h-4" /> 1
                        </span>
                      ) : idx === 1 ? (
                        <span className="text-slate-300">2</span>
                      ) : idx === 2 ? (
                        <span className="text-amber-600">3</span>
                      ) : (
                        <span className="text-slate-500">{idx + 1}</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-white">
                      {row.displayName}{' '}
                      <span className="text-xs font-normal text-slate-400">Lv.{row.level}</span>
                    </td>
                    <td className="py-2.5 px-3 text-xs font-semibold text-emerald-300">
                      {getRankTierLabel(row.tier, lang)}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-xs text-slate-300">
                      {row.wins}W / {row.losses}L ({winRate}%)
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-xs text-amber-300">
                      <span className="inline-flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5" /> {row.smashes}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num font-extrabold text-emerald-400">
                      {row.rating}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
