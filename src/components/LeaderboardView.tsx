import React, { useMemo } from 'react';
import { Award, CalendarClock, Flame, RefreshCw, Trophy, Wifi } from 'lucide-react';
import { Lang } from '../courtRules';
import {
  ActiveSeasonConfig,
  LeaderboardEntry,
  OnlinePlayerPresence,
  PlayerProfile,
  getRankTier,
  getRankTierLabel,
  getRankTierProgress,
  getSeasonCountdown,
} from '../shared/catalog';

interface LeaderboardViewProps {
  lang: Lang;
  entries: LeaderboardEntry[];
  loading: boolean;
  sortBy: 'rating' | 'wins' | 'smashes';
  scope?: 'season' | 'alltime';
  activeSeason?: ActiveSeasonConfig;
  profile?: PlayerProfile;
  onlinePlayers?: OnlinePlayerPresence[];
  currentPlayerId: string;
  onChangeSort: (sort: 'rating' | 'wins' | 'smashes') => void;
  onChangeScope?: (scope: 'season' | 'alltime') => void;
  onRefresh: () => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  lang,
  entries,
  loading,
  sortBy,
  scope = 'season',
  activeSeason,
  profile,
  onlinePlayers = [],
  currentPlayerId,
  onChangeSort,
  onChangeScope,
  onRefresh,
}) => {
  const onlineIdSet = useMemo(
    () => new Set(onlinePlayers.map((p) => p.playerId)),
    [onlinePlayers]
  );

  const countdown = useMemo(
    () => (activeSeason ? getSeasonCountdown(activeSeason.endAt) : null),
    [activeSeason]
  );

  const myRating =
    scope === 'season'
      ? (profile?.seasonRating ?? profile?.rating ?? 1000)
      : (profile?.rating ?? 1000);
  const rankProgress = useMemo(() => getRankTierProgress(myRating), [myRating]);

  const sortedEntries = useMemo(() => {
    const list = [...entries];
    if (scope === 'season') {
      list.sort((a, b) => {
        const aR = a.seasonRating ?? a.rating;
        const bR = b.seasonRating ?? b.rating;
        const aW = a.seasonWins ?? a.wins;
        const bW = b.seasonWins ?? b.wins;
        if (sortBy === 'wins') return bW - aW || bR - aR;
        if (sortBy === 'smashes') return b.smashes - a.smashes || bR - aR;
        return bR - aR || bW - aW;
      });
    } else {
      list.sort((a, b) => {
        if (sortBy === 'wins') return b.wins - a.wins || b.rating - a.rating;
        if (sortBy === 'smashes') return b.smashes - a.smashes || b.rating - a.rating;
        return b.rating - a.rating || b.wins - a.wins;
      });
    }
    return list;
  }, [entries, scope, sortBy]);

  const copy =
    lang === 'bn'
      ? {
          title: 'র‍্যাঙ্কিং ও সিজন',
          sub: 'সক্রিয় সিজন ও সর্বকালের সেরা খেলোয়াড়দের তালিকা',
          scopeSeason: 'এই সিজন',
          scopeAll: 'অল-টাইম',
          sortRating: 'ELO রেটিং',
          sortWins: 'সর্বোচ্চ জয়',
          sortSmashes: 'পাওয়ার স্ম্যাশ',
          empty: 'এখনো কোনো র‍্যাঙ্কড রেকর্ড নেই। প্রথম ম্যাচ খেলে তালিকায় নাম তুলুন!',
          playerCol: 'খেলোয়াড়',
          tierCol: 'র‍্যাঙ্ক টায়ার',
          recordCol: 'জয় / পরাজয়',
          smashCol: 'স্ম্যাশ',
          eloCol: 'ELO',
          endsIn: 'বাকি',
          onlineTag: 'অনলাইন',
          rewardsLabel: 'সিজন রিওয়ার্ড',
        }
      : {
          title: 'RANKINGS & SEASONS',
          sub: 'Compete for seasonal tiers, prize coins, and all-time club glory',
          scopeSeason: 'This Season',
          scopeAll: 'All-Time',
          sortRating: 'ELO Rating',
          sortWins: 'Most Wins',
          sortSmashes: 'Power Smashes',
          empty: 'No ranked player records yet. Play a match to claim #1!',
          playerCol: 'Player',
          tierCol: 'Rank Tier',
          recordCol: 'W / L (Win%)',
          smashCol: 'Smashes',
          eloCol: 'ELO',
          endsIn: 'Ends in',
          onlineTag: 'Online',
          rewardsLabel: 'Season Prizes',
        };

  return (
    <div className="h-full min-h-0 bg-[#0a1324]/85 border border-white/10 rounded-xl p-3 @4xl:p-5 flex flex-col gap-3 backdrop-blur-md">
      {/* Season Banner & Rank Progress */}
      {activeSeason ? (
        <div className="bg-gradient-to-r from-[#0e1f38] via-[#0b182d] to-[#11243d] border border-emerald-400/25 rounded-xl px-3.5 py-2.5 flex flex-col @xl:flex-row @xl:items-center justify-between gap-2.5 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-black uppercase tracking-wider text-emerald-300">
                <Trophy className="w-3 h-3" />
                <span>{activeSeason.name[lang]}</span>
              </span>
              {countdown ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono-num font-bold text-amber-300">
                  <CalendarClock className="w-3.5 h-3.5" />
                  <span>
                    {countdown.ended ? 'Ended' : `${copy.endsIn} ${countdown.label}`}
                  </span>
                </span>
              ) : null}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] @4xl:text-[11px] font-mono-num text-slate-300">
              <span className="text-slate-400 uppercase font-sans font-bold tracking-wide">
                {copy.rewardsLabel}:
              </span>
              <span className="text-amber-300">Gold +{activeSeason.rewards.gold.coins}c/{activeSeason.rewards.gold.gems}g</span>
              <span className="text-sky-300">Plat +{activeSeason.rewards.platinum.coins}c/{activeSeason.rewards.platinum.gems}g</span>
              <span className="text-indigo-300">Dia +{activeSeason.rewards.diamond.coins}c/{activeSeason.rewards.diamond.gems}g</span>
              <span className="text-emerald-300">Master +{activeSeason.rewards.master.coins}c/{activeSeason.rewards.master.gems}g</span>
            </div>
          </div>

          {profile ? (
            <div className="w-full @xl:w-64 shrink-0 bg-[#070d19]/80 border border-white/10 rounded-lg px-3 py-2">
              <div className="flex items-center justify-between text-[10px] font-bold">
                <span className="text-emerald-300 uppercase tracking-wide">
                  {getRankTierLabel(rankProgress.tier, lang)}
                </span>
                <span className="font-mono-num text-white">
                  {myRating} {rankProgress.nextTier ? `/ ${rankProgress.ceil}` : 'MAX'}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all"
                  style={{ width: `${Math.round(rankProgress.pct)}%` }}
                />
              </div>
              <div className="mt-1 text-[10px] text-slate-400 font-mono-num flex justify-between">
                <span>
                  {rankProgress.nextTier
                    ? `+${rankProgress.pointsToNext} to ${getRankTierLabel(rankProgress.nextTier, lang)}`
                    : lang === 'bn'
                      ? 'সর্বোচ্চ টায়ার অর্জিত'
                      : 'Top tier reached'}
                </span>
                <span>
                  {(profile.seasonWins ?? profile.wins)}W / {(profile.seasonLosses ?? profile.losses)}L
                </span>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5 shrink-0">
        <div>
          <h2 className="text-base @4xl:text-lg font-extrabold font-display text-white flex items-center gap-2 tracking-wide">
            <Trophy className="w-4 h-4 @4xl:w-5 @4xl:h-5 text-amber-400" />
            <span>{copy.title}</span>
          </h2>
          <p className="text-[11px] text-slate-400 hidden @4xl:block">{copy.sub}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {onChangeScope ? (
            <div className="inline-flex bg-[#070d19] p-0.5 rounded-lg border border-white/10">
              {(
                [
                  { id: 'season', label: copy.scopeSeason },
                  { id: 'alltime', label: copy.scopeAll },
                ] as const
              ).map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  data-testid={`leaderboard-scope-${sc.id}`}
                  onClick={() => onChangeScope(sc.id)}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                    scope === sc.id ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {sc.label}
                </button>
              ))}
            </div>
          ) : null}

          <div className="inline-flex bg-[#070d19] p-0.5 rounded-lg border border-white/10">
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
                className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer whitespace-nowrap ${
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
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {sortedEntries.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-sm text-slate-400">{copy.empty}</div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto pr-1">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-[#0a1324] z-10">
              <tr className="border-b border-white/10 text-[11px] font-bold uppercase text-slate-400">
                <th className="py-2 px-3">#</th>
                <th className="py-2 px-3">{copy.playerCol}</th>
                <th className="py-2 px-3">{copy.tierCol}</th>
                <th className="py-2 px-3">{copy.recordCol}</th>
                <th className="py-2 px-3">{copy.smashCol}</th>
                <th className="py-2 px-3 text-right">{copy.eloCol}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8 text-sm">
              {sortedEntries.map((row, idx) => {
                const isMe = row.playerId === currentPlayerId;
                const isOnline = onlineIdSet.has(row.playerId);
                const shownRating = scope === 'season' ? (row.seasonRating ?? row.rating) : row.rating;
                const shownWins = scope === 'season' ? (row.seasonWins ?? row.wins) : row.wins;
                const shownLosses = scope === 'season' ? (row.seasonLosses ?? row.losses) : row.losses;
                const total = shownWins + shownLosses;
                const winRate = total > 0 ? Math.round((shownWins / total) * 100) : 0;
                const shownTier = getRankTier(shownRating);
                return (
                  <tr
                    key={row.playerId}
                    className={isMe ? 'bg-emerald-500/12' : 'hover:bg-white/[0.03]'}
                  >
                    <td className="py-2 px-3 font-mono-num font-extrabold">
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
                    <td className="py-2 px-3 font-bold text-white">
                      <span className="inline-flex items-center gap-2 flex-wrap">
                        <span>{row.displayName}</span>
                        <span className="text-[11px] font-normal text-slate-400">Lv.{row.level}</span>
                        {isOnline ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-[9px] font-extrabold uppercase text-emerald-300">
                            <Wifi className="w-2.5 h-2.5" />
                            <span>{copy.onlineTag}</span>
                          </span>
                        ) : null}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-xs font-semibold text-emerald-300">
                      {getRankTierLabel(shownTier, lang)}
                    </td>
                    <td className="py-2 px-3 font-mono-num text-xs text-slate-300">
                      {shownWins}W / {shownLosses}L ({winRate}%)
                    </td>
                    <td className="py-2 px-3 font-mono-num text-xs text-amber-300">
                      <span className="inline-flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5" /> {row.smashes}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-right font-mono-num font-extrabold text-emerald-400">
                      {shownRating}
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
