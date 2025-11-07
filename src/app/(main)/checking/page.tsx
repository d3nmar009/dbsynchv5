"use client";

import { Label } from '@/components/ui/label';
import { DatePicker } from '@/components/ui/date-picker';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { ButtonGroup } from '@/components/ui/button-group';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select as UiSelect, SelectContent as UiSelectContent, SelectItem as UiSelectItem, SelectTrigger as UiSelectTrigger, SelectValue as UiSelectValue } from '@/components/ui/select';
import React from 'react';
import { CheckCircle2, List } from 'lucide-react';


type CompareTownResponse = {
    town: string;
    main: { count: number; totalAmount: number };
    branch: { count: number; totalAmount: number };
    deltas: { count: number; totalAmount: number };
    error?: string;
};

type Town = { towncode: string; town: string };

export default function CheckingPage() {
    const [towns, setTowns] = React.useState<Town[]>([]);
    const [selectedTown, setSelectedTown] = React.useState<string>('');
    const [from, setFrom] = React.useState<string>(() => {
        const d = new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    });
    const [to, setTo] = React.useState<string>(() => {
        const d = new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    });
    const [rowLoading, setRowLoading] = React.useState<Record<string, boolean>>({});
    const [rowResult, setRowResult] = React.useState<Record<string, string>>({});
    const [rowMismatchDates, setRowMismatchDates] = React.useState<Record<string, string[]>>({});
    const [rowUpdating, setRowUpdating] = React.useState<Record<string, boolean>>({});
    const [rowUpdateSummary, setRowUpdateSummary] = React.useState<Record<string, string>>({});
    const [rowDeltaCount, setRowDeltaCount] = React.useState<Record<string, number>>({});
    const [rowDeltaAmount, setRowDeltaAmount] = React.useState<Record<string, number>>({});
    const [globalError, setGlobalError] = React.useState<string | null>(null);
    const [diffOpenTown, setDiffOpenTown] = React.useState<string | null>(null);
    const [diffSelectedDay, setDiffSelectedDay] = React.useState<string>('');
    const [diffLoading, setDiffLoading] = React.useState<boolean>(false);
    const [rowDiffs, setRowDiffs] = React.useState<Record<string, any[]>>({});

    React.useEffect(() => {
        (async () => {
            try {
                const res = await fetch('/api/towns', { cache: 'no-store' });
                const data = await res.json();
                if (!res.ok) throw new Error(data?.error || 'Failed to load towns');
                setTowns(data);
            } catch (err: any) {
                setGlobalError(err.message ?? 'Unknown error');
            }
        })();
    }, []);

    const formatResult = (r: CompareTownResponse) => {
        const amt = (n: number) => new Intl.NumberFormat(undefined, { style: 'currency', currency: 'PHP' }).format(n);
        return `count=${r.branch.count} (${r.deltas.count >= 0 ? '+' : ''}${r.deltas.count}), total=${amt(r.branch.totalAmount)} (${r.deltas.totalAmount >= 0 ? '+' : ''}${amt(r.deltas.totalAmount)})`;
    };

    const runCheck = async (towncode: string) => {
        setRowLoading((s) => ({ ...s, [towncode]: true }));
        setRowResult((s) => ({ ...s, [towncode]: '' }));
        setRowMismatchDates((s) => ({ ...s, [towncode]: [] }));
        try {
            const params = new URLSearchParams();
            params.set('town', towncode);
            if (from) params.set('collectionDateFrom', from);
            if (to) params.set('collectionDateTo', to);
            const res = await fetch(`/api/compare-town?${params.toString()}`, { cache: 'no-store' });
            const data: CompareTownResponse = await res.json();
            if (!res.ok) throw new Error(data?.error || 'Request failed');
            setRowResult((s) => ({ ...s, [towncode]: formatResult(data) }));
            setRowDeltaCount((s) => ({ ...s, [towncode]: Number(data?.deltas?.count ?? 0) }));
            setRowDeltaAmount((s) => ({ ...s, [towncode]: Number(data?.deltas?.totalAmount ?? 0) }));

            const isMismatch = (data.deltas?.count ?? 0) !== 0 || (data.deltas?.totalAmount ?? 0) !== 0;
            if (isMismatch) {
                const dailyRes = await fetch(`/api/compare-town-daily?${params.toString()}`, { cache: 'no-store' });
                const daily = await dailyRes.json();
                if (dailyRes.ok && Array.isArray(daily?.mismatched)) {
                    const days: string[] = daily.mismatched.map((d: any) => d.date);
                    setRowMismatchDates((s) => ({ ...s, [towncode]: days }));
                }
            }
        } catch (err: any) {
            setRowResult((s) => ({ ...s, [towncode]: `Error: ${err.message ?? 'Unknown error'}` }));
        } finally {
            setRowLoading((s) => ({ ...s, [towncode]: false }));
        }
    };

    const updateCollection = async (towncode: string, target: 'main' | 'branch') => {
        setRowUpdating((s) => ({ ...s, [towncode]: true }));
        setRowUpdateSummary((s) => ({ ...s, [towncode]: '' }));
        try {
            const res = await fetch('/api/update-collection-ts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ town: towncode, dates: rowMismatchDates[towncode], target }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data?.error || 'Update failed');
            const msg = `Updated: main=${data.totals?.main ?? 0}, branch=${data.totals?.branch ?? 0}`;
            setRowUpdateSummary((s) => ({ ...s, [towncode]: msg }));
        } catch (err: any) {
            setRowUpdateSummary((s) => ({ ...s, [towncode]: `Error: ${err.message ?? 'Unknown error'}` }));
        } finally {
            setRowUpdating((s) => ({ ...s, [towncode]: false }));
        }
    };

    const fetchRowDiffs = async (towncode: string, day: string) => {
        if (!day) return;
        setDiffLoading(true);
        try {
            const params = new URLSearchParams();
            params.set('town', towncode);
            params.set('day', day);
            const res = await fetch(`/api/compare-town-rows?${params.toString()}`, { cache: 'no-store' });
            const data = await res.json();
            if (!res.ok) throw new Error(data?.error || 'Failed to load row diffs');
            setRowDiffs((s) => ({ ...s, [towncode]: data?.diffs ?? [] }));
        } catch (err) {
            // noop, could surface toast
        } finally {
            setDiffLoading(false);
        }
    };

    const openDiffsModal = (towncode: string) => {
        const firstDay = rowMismatchDates[towncode]?.[0] ?? '';
        setDiffSelectedDay(firstDay);
        setDiffOpenTown(towncode);
        if (firstDay) void fetchRowDiffs(towncode, firstDay);
    };

    const runSelected = async () => {
        if (!selectedTown) return;
        await runCheck(selectedTown);
    };

    const runAll = async () => {
        for (const t of towns) {
            // sequential to avoid hammering DBs
            // eslint-disable-next-line no-await-in-loop
            await runCheck(t.towncode);
        }
    };

    return (
        <div className="min-h-dvh">
            <header className="border-b">
                <div className="mx-auto max-w-6xl px-4 py-6 flex items-center justify-between gap-4">
                    <div>
                        <Label className="text-2xl font-semibold">Database Collection Checker </Label>
                        <p className="text-sm text-slate-600">Compare MAIN vs Branch totals per town and date range.</p>
                    </div>
                </div>
            </header>
            <main className="mx-auto max-w-6xl px-4 py-6">
                <div className="rounded-xl border p-4 shadow-sm">
                    <form className="grid grid-cols-1 gap-4 md:grid-cols-12">
                        <div className="md:col-span-5 flex flex-col gap-2">
                            <Label>Town</Label>
                            <Select
                                value={selectedTown === '' ? 'all' : selectedTown}
                                onValueChange={(v) => setSelectedTown(v === 'all' ? '' : v)}
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Select town" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All towns</SelectItem>
                                    {towns
                                        .filter((t) => t.town.toLowerCase() !== 'main' && t.towncode.toLowerCase() !== 'main')
                                        .map((t) => (
                                            <SelectItem key={t.towncode} value={t.towncode}>
                                                ({t.towncode}) {t.town}
                                            </SelectItem>
                                        ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="md:col-span-3 flex flex-col gap-2">
                            <Label>Date from</Label>
                            <DatePicker value={from} onChange={setFrom} />
                        </div>
                        <div className="md:col-span-3 flex flex-col gap-2">
                            <Label>Date to</Label>
                            <DatePicker value={to} onChange={setTo} />
                        </div>
                        <div className="flex items-end gap-2 md:col-span-12">
                            <button
                                type="button"
                                onClick={runSelected}
                                className="inline-flex items-center rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow hover:bg-slate-800 disabled:opacity-50"
                                disabled={!selectedTown}
                            >
                                Check selected
                            </button>
                            <button
                                type="button"
                                onClick={runAll}
                                className="inline-flex items-center rounded-md bg-slate-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-slate-500 disabled:opacity-50"
                                disabled={towns.length === 0}
                            >
                                Check all
                            </button>
                        </div>
                    </form>
                </div>

                <div className="mt-6 overflow-hidden rounded-xl border shadow-sm dark:border-zinc-800">
                    <table className="min-w-full text-sm text-slate-700 border border-slate-200 dark:text-slate-200 dark:border-zinc-800">
                        <thead className="text-left text-xs uppercase tracking-wider text-slate-500 dark:bg-zinc-900 dark:text-slate-400">
                            <tr>
                                <th className="px-4 py-3 w-12 border-b border-slate-200 dark:border-zinc-800">No</th>
                                <th className="px-4 py-3 w-40 border-b border-slate-200 dark:border-zinc-800">Town Name</th>
                                <th className="px-4 py-3 border-b border-slate-200 dark:border-zinc-800">Result</th>
                            </tr>
                        </thead>
                        <tbody>
                            {towns.map((t, idx) => (
                                <tr key={t.towncode}>
                                    <td className="px-4 py-3 align-top border-t border-slate-200 dark:border-zinc-800">{idx + 1}</td>
                                    <td className="px-4 py-3 align-top border-t border-slate-200 dark:border-zinc-800">
                                        <div className="font-medium">{t.town}</div>
                                        {/* <div className="text-xs text-slate-500">{t.towncode}</div> */}
                                    </td>
                                    <td className="px-4 py-3 align-top border-t border-slate-200 dark:border-zinc-800">
                                        {rowLoading[t.towncode] ? (
                                            <span className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300">
                                                <span className="h-3 w-3 animate-spin rounded-full border-2 border-slate-400 border-t-transparent" />
                                                Fetching…
                                            </span>
                                        ) : rowResult[t.towncode] ? (
                                            <div className="space-y-1">
                                                {rowResult[t.towncode].toLowerCase().startsWith('error') ? (
                                                    <span>{rowResult[t.towncode]}</span>
                                                ) : ((rowDeltaCount[t.towncode] ?? 0) === 0 && (rowDeltaAmount[t.towncode] ?? 0) === 0) ? (
                                                    <span className="inline-flex items-center gap-2 text-emerald-700">
                                                        <CheckCircle2 className="h-4 w-4" />
                                                        Data matches
                                                    </span>
                                                ) : (
                                                    <Label>{rowResult[t.towncode]}</Label>
                                                )}
                                                {!rowResult[t.towncode].toLowerCase().startsWith('error') && ((rowDeltaCount[t.towncode] ?? 0) !== 0 || (rowDeltaAmount[t.towncode] ?? 0) !== 0) && rowMismatchDates[t.towncode] && rowMismatchDates[t.towncode].length > 0 ? (
                                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                                        <span>Mismatched days:</span>
                                                        <span className="font-medium">{rowMismatchDates[t.towncode].join(', ')}</span>
                                                        {((rowDeltaCount[t.towncode] ?? 0) !== 0) ? (
                                                            <div className="flex items-center gap-2">
                                                                <ButtonGroup>
                                                                    <Button
                                                                        variant="outline"
                                                                        type="button"
                                                                        onClick={() => updateCollection(t.towncode, 'main')}
                                                                        disabled={rowUpdating[t.towncode]}
                                                                    >
                                                                        {rowUpdating[t.towncode] ? 'Updating…' : 'Update MAIN'}
                                                                    </Button>
                                                                    <Button
                                                                        variant="outline"
                                                                        type="button"
                                                                        onClick={() => updateCollection(t.towncode, 'branch')}
                                                                        disabled={rowUpdating[t.towncode]}
                                                                    >
                                                                        {rowUpdating[t.towncode] ? 'Updating…' : 'Update BRANCH'}
                                                                    </Button>
                                                                    <Button
                                                                        variant="outline"
                                                                        type="button"
                                                                        onClick={() => openDiffsModal(t.towncode)}
                                                                        title="View row differences"
                                                                    >
                                                                        <List className="h-4 w-4" />
                                                                    </Button>
                                                                </ButtonGroup>
                                                            </div>
                                                        ) : null}
                                                        {rowUpdateSummary[t.towncode] ? (
                                                            <span className="text-slate-500">{rowUpdateSummary[t.towncode]}</span>
                                                        ) : null}
                                                    </div>
                                                ) : null}
                                            </div>
                                        ) : (
                                            <span className="text-slate-400">—</span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {globalError ? (
                        <div className="border-t px-4 py-3 text-sm text-red-600">{globalError}</div>
                    ) : null}
                </div>
            </main>
            <Dialog open={!!diffOpenTown} onOpenChange={(o) => setDiffOpenTown(o ? diffOpenTown : null)}>
                <DialogContent className="max-w-4xl">
                    <DialogHeader>
                        <DialogTitle>Row differences for town {diffOpenTown}</DialogTitle>
                    </DialogHeader>
                    <div className="flex items-center gap-2 mb-3">
                        <Label className="text-sm">Day</Label>
                        <UiSelect value={diffSelectedDay} onValueChange={(v) => { setDiffSelectedDay(v); if (diffOpenTown) void fetchRowDiffs(diffOpenTown, v); }}>
                            <UiSelectTrigger className="w-48">
                                <UiSelectValue placeholder="Select day" />
                            </UiSelectTrigger>
                            <UiSelectContent>
                                {(diffOpenTown ? (rowMismatchDates[diffOpenTown] ?? []) : []).map((d) => (
                                    <UiSelectItem key={d} value={d}>{d}</UiSelectItem>
                                ))}
                            </UiSelectContent>
                        </UiSelect>
                    </div>
                    <div className="max-h-[60vh] overflow-auto border rounded">
                        {diffLoading ? (
                            <div className="p-4 text-sm text-slate-500">Loading…</div>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-12">#</TableHead>
                                        <TableHead>Account Number</TableHead>
                                        <TableHead>Bill Number</TableHead>
                                        <TableHead>Have on Main</TableHead>
                                        <TableHead>Have on Branch</TableHead>
                                        <TableHead>Main TS</TableHead>
                                        <TableHead>Branch TS</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {(diffOpenTown ? (rowDiffs[diffOpenTown] ?? []) : []).map((r: any, i: number) => (
                                        <TableRow key={`${r.key}-${i}`}>
                                            <TableCell>{i + 1}</TableCell>
                                            <TableCell>{r.Account_Number}</TableCell>
                                            <TableCell>{r.BillNumber ?? '—'}</TableCell>
                                            <TableCell>{String(r.haveOnMain)}</TableCell>
                                            <TableCell>{String(r.haveOnBranch)}</TableCell>
                                            <TableCell className="font-mono text-xs">{r.mainTS ?? '—'}</TableCell>
                                            <TableCell className="font-mono text-xs">{r.branchTS ?? '—'}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}

