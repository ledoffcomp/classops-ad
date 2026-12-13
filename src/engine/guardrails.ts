import type { GuardrailResult, RiskLevel } from '../types/domain';

interface ForbiddenRule {
  pattern: RegExp;
  reason: string;
}

const FORBIDDEN_RULES: ForbiddenRule[] = [
  {
    pattern: /\b(Format-Volume|Clear-Disk|Initialize-Disk|format\s+[a-z]:)\b/i,
    reason: 'Обнаружена команда форматирования или очистки диска (Format-Volume / Clear-Disk).',
  },
  {
    pattern:
      /Remove-Item\b[^\n]*((?:["']?[a-z]:[\\/]?["']?(?:\s|$))|(?:\\Windows|\\Program Files(?: \(x86\))?|\\Users)["']?(?:\s|$|-Recurse))/i,
    reason: 'Обнаружено рекурсивное удаление системных каталогов или корня диска (Remove-Item).',
  },
  {
    pattern: /\b(rd\s+\/s|rmdir\s+\/s|del\s+\/f\s+\/s\s+\/q)\b[^\n]*C:\\/i,
    reason: 'Обнаружена деструктивная очистка системного диска (rd /s, del /f).',
  },
  {
    pattern: /\bRemove-ADOrganizationalUnit\b/i,
    reason: 'Запрещено удаление организационных подразделений Active Directory (Remove-ADOrganizationalUnit).',
  },
  {
    pattern: /\bRemove-ADUser\b/i,
    reason: 'Запрещено массовое удаление доменных учетных записей (Remove-ADUser). Используйте блокировку учетки.',
  },
  {
    pattern: /\bRemove-ADComputer\b/i,
    reason: 'Запрещено удаление учетных записей компьютеров из домена (Remove-ADComputer).',
  },
  {
    pattern: /\bStop-Service\b[^\n]*\b(NTDS|DNS|KDC|Netlogon|DFSR|WinRM)\b/i,
    reason: 'Запрещена остановка критических служб контроллера домена или WinRM (NTDS/DNS/KDC/Netlogon).',
  },
  {
    pattern: /\bSet-NetFirewallProfile\b[^\n]*-Enabled\s+False/i,
    reason: 'Запрещено полное отключение брандмауэра Windows (Set-NetFirewallProfile -Enabled False).',
  },
  {
    pattern: /\b(Stop-Computer|Restart-Computer)\b[^\n]*-ComputerName\s+["']?(DC|AD|FILESRV)/i,
    reason: 'Запрещено отключение или перезагрузка серверной инфраструктуры (DC/FILESRV).',
  },
];

export function evaluateScriptGuardrails(script: string): GuardrailResult {
  const violations: string[] = [];
  const warnings: string[] = [];

  for (const rule of FORBIDDEN_RULES) {
    if (rule.pattern.test(script)) {
      violations.push(rule.reason);
    }
  }

  let riskLevel: RiskLevel = 'low';

  if (violations.length > 0) {
    riskLevel = 'high';
  } else if (
    /\b(Restart-Computer|Stop-Computer|Remove-LocalGroupMember|Remove-ADGroupMember|msiexec\s+\/x|uninstall|Set-AppLockerPolicy)\b/i.test(
      script
    )
  ) {
    riskLevel = 'medium';
    if (/\bRestart-Computer\b/i.test(script)) {
      warnings.push('Скрипт перезагрузит рабочие станции — убедитесь, что занятия сейчас не идут.');
    }
    if (/\bStop-Computer\b/i.test(script)) {
      warnings.push('Скрипт выключит рабочие станции — несохранённые данные пользователей могут быть потеряны.');
    }
    if (/\bSet-AppLockerPolicy\b/i.test(script)) {
      warnings.push('Изменение политик AppLocker ограничивает запуск программ для указанных пользователей.');
    }
  } else if (
    /\b(Start-Process|Add-LocalGroupMember|Add-ADGroupMember|Set-ADAccountPassword|Unlock-ADAccount|icacls)\b/i.test(
      script
    )
  ) {
    riskLevel = 'medium';
  }

  return {
    allowed: violations.length === 0,
    riskLevel,
    violations,
    warnings,
  };
}
