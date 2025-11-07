"use client";

import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Info, Play, CheckCircle, XCircle, Settings as SettingsIcon } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';

type Town = { towncode: string; town: string };

export default function MainPage() {
  const [towns, setTowns] = React.useState<Town[]>([]);
  const [selectedTown, setSelectedTown] = React.useState<string>('');
  const [rowLoading, setRowLoading] = React.useState<Record<string, boolean>>({});
  const [rowResult, setRowResult] = React.useState<Record<string, string>>({});
  const [rowDetails, setRowDetails] = React.useState<Record<string, any>>({});
  const [openTown, setOpenTown] = React.useState<string | null>(null);
  const [globalError, setGlobalError] = React.useState<string | null>(null);
  const [showSecret, setShowSecret] = React.useState<boolean>(false);
  const [execLoading, setExecLoading] = React.useState<boolean>(false);
  const isSyncing = React.useMemo(() => Object.values(rowLoading).some(Boolean), [rowLoading]);

  // Auto-sync settings
  const [autoEnabled, setAutoEnabled] = React.useState<boolean>(false);
  const [autoMinutes, setAutoMinutes] = React.useState<number>(5);
  const [settingsOpen, setSettingsOpen] = React.useState<boolean>(false);
  const scheduleRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const isRunningRef = React.useRef<boolean>(false);
  const [nextRunAt, setNextRunAt] = React.useState<number | null>(null);
  const [nowTs, setNowTs] = React.useState<number>(Date.now());
  const tickRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const onSynchRef = React.useRef<() => Promise<void>>(async () => {});

  React.useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/towns', { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'Failed to load towns');
        setTowns(data);
      } catch (err: any) {
        setGlobalError(err?.message ?? 'Unknown error');
      }
    })();
  }, []);

  // Load persisted config
  React.useEffect(() => {
    try {
      const raw = localStorage.getItem('main.autoSync');
      if (raw) {
        const cfg = JSON.parse(raw);
        if (typeof cfg?.enabled === 'boolean') setAutoEnabled(cfg.enabled);
        if (typeof cfg?.minutes === 'number' && cfg.minutes > 0) setAutoMinutes(cfg.minutes);
      }
    } catch {}
  }, []);

  // Persist config
  React.useEffect(() => {
    try {
      localStorage.setItem('main.autoSync', JSON.stringify({ enabled: autoEnabled, minutes: autoMinutes }));
    } catch {}
  }, [autoEnabled, autoMinutes]);

  // Tick every second for countdown
  React.useEffect(() => {
    tickRef.current = setInterval(() => setNowTs(Date.now()), 1000);
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, []);

  const clearSchedule = React.useCallback(() => {
    if (scheduleRef.current) {
      clearTimeout(scheduleRef.current);
      scheduleRef.current = null;
    }
    setNextRunAt(null);
  }, []);

  const syncTown = async (towncode: string) => {
    setRowLoading((s) => ({ ...s, [towncode]: true }));
    setRowResult((s) => ({ ...s, [towncode]: '' }));
    try {
      const res = await fetch('/api/sync-accounting-code1', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ town: towncode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Sync failed');
      setRowDetails((s) => ({ ...s, [towncode]: data }));
      const summary = Array.isArray(data)
        ? `Tables: ${data.length} (details)`
        : `Done (details)`;
      setRowResult((s) => ({ ...s, [towncode]: summary }));
    } catch (err: any) {
      setRowResult((s) => ({ ...s, [towncode]: `Error: ${err?.message ?? 'Unknown error'}` }));
    } finally {
      setRowLoading((s) => ({ ...s, [towncode]: false }));
    }
  };

  const onSynch = React.useCallback(async () => {
    if (isRunningRef.current || execLoading) return;
    if (autoEnabled) clearSchedule();
    isRunningRef.current = true;
    try {
      if (!selectedTown) {
        for (const t of towns) {
          // eslint-disable-next-line no-await-in-loop
          await syncTown(t.towncode);
        }
      } else {
        await syncTown(selectedTown);
      }
    } finally {
      isRunningRef.current = false;
      if (autoEnabled && autoMinutes > 0 && towns.length > 0) {
        const ms = autoMinutes * 60 * 1000;
        setNextRunAt(Date.now() + ms);
        scheduleRef.current = setTimeout(() => {
          onSynchRef.current();
        }, ms);
      }
    }
  }, [execLoading, autoEnabled, autoMinutes, towns, selectedTown, clearSchedule]);

  React.useEffect(() => {
    onSynchRef.current = onSynch;
  }, [onSynch]);

  // Keyboard toggle for secret button (Alt+O to toggle, Escape to hide)
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && (e.key === 'o' || e.key === 'O')) {
        e.preventDefault();
        setShowSecret((v) => !v);
      }
      if (e.key === 'Escape') {
        setShowSecret(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Replace previous scheduleNext usage with a stable effect
  React.useEffect(() => {
    clearSchedule();
    if (autoEnabled && autoMinutes > 0 && towns.length > 0) {
      const ms = autoMinutes * 60 * 1000;
      setNextRunAt(Date.now() + ms);
      scheduleRef.current = setTimeout(() => {
        onSynchRef.current();
      }, ms);
    }
    return () => clearSchedule();
  }, [autoEnabled, autoMinutes, towns.length, clearSchedule]);

  const nextLabel = React.useMemo(() => {
    if (!autoEnabled) return 'Auto-sync off';
    if (isSyncing) return 'Auto-sync running…';
    if (nextRunAt) {
      const ms = Math.max(0, nextRunAt - nowTs);
      const total = Math.ceil(ms / 1000);
      const m = Math.floor(total / 60);
      const s = total % 60;
      return `Next auto-sync: ${m}:${String(s).padStart(2, '0')}`;
    }
    return 'Auto-sync waiting…';
  }, [autoEnabled, isSyncing, nextRunAt, nowTs]);

  const onExecute = async () => {
    const executeForTown = async (towncode: string) => {
      try {
        const res = await fetch('/api/execute-query', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ town: towncode }),
        });
        const data = await res.json();
        if (!res.ok) {
          const msg = typeof data?.error === 'string' ? data.error : 'Execute failed';
          setRowResult((s) => ({ ...s, [towncode]: `Execute error: ${msg}` }));
          return false;
        }
        const info = typeof data === 'number' ? ` (${data})` : '';
        setRowResult((s) => ({ ...s, [towncode]: `Execute success${info}` }));
        return true;
      } catch (err: any) {
        setRowResult((s) => ({ ...s, [towncode]: `Execute error: ${err?.message ?? 'Unknown error'}` }));
        return false;
      }
    };

    setExecLoading(true);
    try {
      if (!selectedTown) {
        for (const t of towns) {
          // eslint-disable-next-line no-await-in-loop
          await executeForTown(t.towncode);
        }
        alert('Execute completed for all towns');
      } else {
        await executeForTown(selectedTown);
        alert('Execute completed');
      }
    } finally {
      setExecLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Main</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">Welcome to the main dashboard.</p>
        </div>
        <div className="pt-1 flex items-center gap-3">
          <span className={`text-xs ${autoEnabled ? 'text-slate-500' : 'text-slate-400'}`}>{nextLabel}</span>
          <Button variant="outline" size="icon" title="Settings" onClick={() => setSettingsOpen(true)}>
            <SettingsIcon className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="mt-6 rounded-xl border p-4 shadow-sm">
        <form className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-6 flex flex-col gap-2">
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
          <div className="md:col-span-6 flex items-end">
            <Button
              type="button"
              onClick={onSynch}
              className="ml-auto"
              disabled={isSyncing || execLoading || towns.length === 0}
            >
              {isSyncing || isRunningRef.current ? (
                <span className="inline-flex items-center gap-2">
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/70 border-t-transparent" />
                  Synching…
                </span>
              ) : (
                'Synch'
              )}
            </Button>
          </div>
        </form>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl">
        <table className="min-w-full text-sm text-slate-700 border border-slate-200 dark:text-slate-200 dark:border-zinc-800">
          <thead className="text-left text-xs uppercase tracking-wider text-slate-500 dark:bg-zinc-900 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3 w-12 border-b border-slate-200 dark:border-zinc-800">No</th>
              <th className="px-4 py-3 w-40 border-b border-slate-200 dark:border-zinc-800">Town Name</th>
              <th className="px-4 py-3 border-b border-slate-200 dark:border-zinc-800">Result</th>
            </tr>
          </thead>
          <tbody>
            {towns.map((t, idx) => {
              const isLoading = !!rowLoading[t.towncode] || execLoading;
              const details = rowDetails[t.towncode];
              let status: 'success' | 'error' | null = null;
              if (!isLoading) {
                if (Array.isArray(details)) {
                  const anyErr = details.some((entry: any) => {
                    const tableName = Object.keys(entry)[0];
                    const tableData = entry[tableName] || {};
                    return !!tableData?.error;
                  });
                  status = anyErr ? 'error' : 'success';
                } else if (rowResult[t.towncode]) {
                  status = String(rowResult[t.towncode]).toLowerCase().includes('error') ? 'error' : null;
                }
              }
              const rowClass =
                isLoading
                  ? 'bg-amber-200 dark:bg-amber-900/60'
                  : status === 'error'
                  ? 'bg-red-200 dark:bg-red-900/60'
                  : status === 'success'
                  ? 'bg-emerald-200 dark:bg-emerald-900/60'
                  : '';
              const cellPad = isLoading ? 'py-2.5' : 'py-1';
              return (
              <tr key={t.towncode} className={rowClass}>
                <td className={`px-4 ${cellPad} align-top border-t border-slate-200 dark:border-zinc-800`}>{idx + 1}</td>
                <td className={`px-4 ${cellPad} align-top border-t border-slate-200 dark:border-zinc-800`}>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); syncTown(t.towncode); }}
                    disabled={!!rowLoading[t.towncode] || execLoading}
                    className="font-medium text-left underline-offset-2 hover:underline cursor-pointer disabled:opacity-50"
                    title="Sync this town"
                  >
                    <span className="inline-flex items-center gap-2">
                      {status === 'error' ? (
                        <XCircle className="h-4 w-4 text-red-600" />
                      ) : status === 'success' ? (
                        <CheckCircle className="h-4 w-4 text-emerald-600" />
                      ) : null}
                      <span>{t.town}</span>
                    </span>
                  </button>
                </td>
                <td className={`px-4 ${cellPad} align-top border-t border-slate-200 dark:border-zinc-800`}>
                  {rowLoading[t.towncode] ? (
                    <span className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300">
                      <span className="h-3 w-3 animate-spin rounded-full border-2 border-slate-400 border-t-transparent" />
                      Synching…
                    </span>
                  ) : rowResult[t.towncode] ? (
                    <span className="inline-flex items-center gap-2">
                      <span>{rowResult[t.towncode]}</span>
                      {rowDetails[t.towncode] ? (
                        <Dialog open={openTown === t.towncode} onOpenChange={(o) => setOpenTown(o ? t.towncode : null)}>
                          <DialogTrigger asChild>
                            <button type="button" className="inline-flex items-center rounded border border-slate-300 p-1 hover:bg-slate-50">
                              <Info className="h-4 w-4" />
                            </button>
                          </DialogTrigger>
                          <DialogContent className="w-[1000px]">
                            <DialogHeader>
                              <DialogTitle>Sync details for ({t.towncode}) {t.town}</DialogTitle>
                            </DialogHeader>
                            <div className="max-h-[60vh] overflow-auto text-sm">
                              {Array.isArray(rowDetails[t.towncode]) ? (
                                <Table>
                                  <TableHeader>
                                    <TableRow>
                                      <TableHead>Table</TableHead>
                                      <TableHead className="text-right">M: Inserted</TableHead>
                                      <TableHead className="text-right">M: Updated</TableHead>
                                      <TableHead className="text-right">B: Inserted</TableHead>
                                      <TableHead className="text-right">B: Updated</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {rowDetails[t.towncode].map((entry: any, i: number) => {
                                      const tableName = Object.keys(entry)[0];
                                      const tableData = entry[tableName] || {};

                                      // Error state row
                                      if (tableData?.error) {
                                        return (
                                          <TableRow
                                            key={`${tableName}-${i}`}
                                            className="bg-red-50 dark:bg-red-950/40"
                                          >
                                            <TableCell className="font-medium">
                                              <div className="flex items-center gap-2">
                                                <XCircle className="h-4 w-4 text-red-600" />
                                                <span>{tableName}</span>
                                              </div>
                                            </TableCell>
                                            <TableCell colSpan={4} className="text-red-700 dark:text-red-300">
                                              {String(tableData.error)}
                                            </TableCell>
                                          </TableRow>
                                        );
                                      }

                                      // Success state row
                                      const { resultMain, resultBranch } = tableData;
                                      const mIns = resultMain?.inserted ?? 0;
                                      const mUpd = resultMain?.updated ?? 0;
                                      const bIns = resultBranch?.inserted ?? 0;
                                      const bUpd = resultBranch?.updated ?? 0;

                                      const changedClass = (v: number) =>
                                        v > 0
                                          ? 'text-emerald-700 font-semibold dark:text-emerald-300'
                                          : 'text-slate-600 dark:text-slate-400';

                                      return (
                                        <TableRow
                                          key={`${tableName}-${i}`}
                                          className="bg-emerald-50 dark:bg-emerald-950/30"
                                        >
                                          <TableCell className="font-medium">
                                            <div className="flex items-center gap-2">
                                              <CheckCircle className="h-4 w-4 text-emerald-600" />
                                              <span>{tableName}</span>
                                            </div>
                                          </TableCell>
                                          <TableCell className={`text-right ${changedClass(mIns)}`}>{mIns}</TableCell>
                                          <TableCell className={`text-right ${changedClass(mUpd)}`}>{mUpd}</TableCell>
                                          <TableCell className={`text-right ${changedClass(bIns)}`}>{bIns}</TableCell>
                                          <TableCell className={`text-right ${changedClass(bUpd)}`}>{bUpd}</TableCell>
                                        </TableRow>
                                      );
                                    })}
                                  </TableBody>
                                </Table>
                              ) : (
                                <div className="text-sm">No details available.</div>
                              )}
                            </div>
                          </DialogContent>
                        </Dialog>
                      ) : null}
                    </span>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
        {globalError ? (
          <div className="border-t px-4 py-3 text-sm text-red-600">{globalError}</div>
        ) : null}
      </div>

      {/* Settings modal */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Auto sync settings</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <Label className="text-sm">Enable auto-sync</Label>
              <Switch checked={autoEnabled} onCheckedChange={setAutoEnabled} />
            </div>
            <div className="grid grid-cols-3 items-center gap-3">
              <Label className="text-sm col-span-2">Interval (minutes)</Label>
              <Input
                type="number"
                min={1}
                value={autoMinutes}
                onChange={(e) => setAutoMinutes(Math.max(1, Number(e.target.value) || 1))}
              />
            </div>
            <p className="text-xs text-slate-500">When enabled, "Synch" runs every {autoMinutes} minute(s). The interval waits between completed runs.</p>
          </div>
        </DialogContent>
      </Dialog>

      {showSecret ? (
        <button
          type="button"
          onClick={onExecute}
          disabled={execLoading}
          aria-label="Execute query"
          className="fixed bottom-6 right-6 inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-400 disabled:opacity-60"
          title="Execute query"
        >
          <Play className="h-5 w-5" />
        </button>
      ) : null}
    </div>
  );
}

