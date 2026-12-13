import React from 'react';
import { Cpu, HardDrive, PowerOff, Terminal } from 'lucide-react';
import { useComputerCpuLoad } from '../../store/AppContext';
import type { Computer, Student } from '../../types/domain';
import { SoftwareIcon, StudentAvatar } from '../common/BrandIcons';

interface WorkstationHeroIllustrationProps {
  computer: Computer;
  activeStudent?: Student;
}

export const WorkstationHeroIllustration: React.FC<WorkstationHeroIllustrationProps> = React.memo(
  ({ computer, activeStudent }) => {
    const liveCpuLoad = useComputerCpuLoad(computer.id, computer.specs.cpuLoad);
    const isOffline = computer.status === 'offline';
    const isRunning = computer.status === 'running_task';
    const displayCpuLoad = isOffline ? 0 : liveCpuLoad;

    const desktopIcons = computer.installedSoftware
      .filter((sw, idx, arr) => arr.findIndex((x) => x.catalogId === sw.catalogId) === idx)
      .slice(0, 6);

    return (
      <div className="relative flex items-end gap-3 select-none" aria-hidden="true">
        {/* Монитор + клавиатура */}
        <div className="flex flex-col items-center">
          <div className="monitor-bezel w-48 rounded-xl p-1.5">
            {isOffline ? (
              <div className="monitor-screen-off flex h-24 flex-col items-center justify-center rounded-[5px] border border-slate-800 text-slate-500">
                <PowerOff className="h-5 w-5" />
                <span className="mt-1 font-mono text-[10px]">NO SIGNAL</span>
              </div>
            ) : isRunning ? (
              <div className="flex h-24 flex-col justify-between rounded-[5px] border border-cyan-500/35 bg-slate-950 p-2 font-mono text-[10px] text-emerald-400">
                <div className="flex items-center gap-1 text-cyan-300">
                  <Terminal className="h-3 w-3" />
                  <span>WinRM Active</span>
                </div>
                <div>Applying script...</div>
                <div className="h-1 w-full overflow-hidden rounded bg-slate-800">
                  <div className="h-full w-3/4 animate-pulse bg-gradient-to-r from-blue-500 to-cyan-400" />
                </div>
              </div>
            ) : (
              <div className="relative flex h-24 flex-col justify-between overflow-hidden rounded-[5px] border border-slate-700/70 bg-gradient-to-br from-slate-900 via-[#0d182d] to-[#0a233d] p-2 text-white">
                <div className="flex items-center justify-between font-mono text-[10px] text-cyan-200">
                  <span className="flex items-center gap-1">
                    <Cpu className="h-2.5 w-2.5 text-cyan-400" /> {displayCpuLoad}%
                  </span>
                  <span>{computer.specs.ramUsedGb}G RAM</span>
                </div>

                <div className="flex items-center gap-1.5 rounded border border-white/10 bg-white/10 px-1.5 py-1">
                  {activeStudent ? (
                    <>
                      <StudentAvatar
                        fullName={activeStudent.fullName}
                        status={activeStudent.accountStatus}
                        size="xs"
                      />
                      <span className="truncate font-mono text-[10px] font-medium">
                        {activeStudent.samAccountName}
                      </span>
                    </>
                  ) : (
                    <span className="truncate font-mono text-[10px] text-slate-300">
                      {computer.currentUser ?? 'Windows 11 Pro'}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 rounded bg-slate-950/75 px-1.5 py-0.5">
                  {desktopIcons.map((sw) => (
                    <SoftwareIcon key={sw.id} catalogId={sw.catalogId} name={sw.name} size={11} />
                  ))}
                </div>
              </div>
            )}

            <div className="mt-1 flex justify-end px-1">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isOffline
                    ? 'bg-slate-600'
                    : isRunning
                    ? 'animate-pulse bg-sky-400 shadow-[0_0_6px_#38BDF8]'
                    : 'bg-emerald-400 shadow-[0_0_6px_#34D399]'
                }`}
              />
            </div>
          </div>
          {/* Ножка и клавиатура */}
          <div className="h-2 w-4 bg-slate-500 dark:bg-slate-700" />
          <div className="h-1 w-14 rounded-full bg-slate-400 dark:bg-slate-600" />
          <div className="mt-1 h-1.5 w-32 rounded-xs border border-slate-400/50 bg-slate-300/80 dark:border-slate-700 dark:bg-slate-800" />
        </div>

        {/* Системный блок с RGB-индикацией */}
        <div className="flex h-24 w-10 flex-col items-center justify-between rounded-lg border border-slate-400/40 bg-slate-900 p-1.5 shadow-md dark:border-slate-700">
          <div className="w-full space-y-1">
            <div className="h-1 w-full rounded-xs bg-slate-700" />
            <div className="h-1 w-full rounded-xs bg-slate-700" />
            <div
              className={`h-0.5 w-full rounded-full ${
                isOffline ? 'bg-slate-700' : 'bg-gradient-to-r from-blue-500 to-cyan-400'
              }`}
            />
          </div>
          <div className="flex flex-col items-center gap-1">
            <HardDrive className="h-3 w-3 text-slate-400" />
            <span
              className={`h-2 w-2 rounded-full ${
                isOffline
                  ? 'bg-slate-600'
                  : 'bg-emerald-400 shadow-[0_0_6px_var(--led-ok)]'
              }`}
            />
          </div>
        </div>
      </div>
    );
  }
);
WorkstationHeroIllustration.displayName = 'WorkstationHeroIllustration';
