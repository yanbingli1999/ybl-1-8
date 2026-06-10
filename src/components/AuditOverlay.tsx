import { useGameStore } from '@/store/useGameStore'
import type { AuditEvent } from '@/data/gameData'
import { ShieldAlert, AlertTriangle, Coins, FileSearch, Siren, Ban } from 'lucide-react'

export default function AuditOverlay() {
  const auditEvent = useGameStore(s => s.auditEvent)
  const showAudit = useGameStore(s => s.showAudit)
  const dismissAudit = useGameStore(s => s.dismissAudit)

  if (!showAudit || !auditEvent) return null

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center" onClick={dismissAudit}>
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm audit-overlay-bg" />
      <div className="relative z-10 flex flex-col items-center">
        <AuditAnimation type={auditEvent.type} severity={auditEvent.severity} />
        <div className="mt-5 text-center max-w-md px-4">
          <h2 className="font-display text-2xl tracking-wider glitch-text mb-1"
              style={{
                color: auditEvent.severity === 'high' ? '#ff4466' : auditEvent.severity === 'medium' ? '#ffaa33' : '#ffdd55',
                textShadow: auditEvent.severity === 'high' ? '0 0 20px #ff446680' : undefined,
              }}>
            ⚠ 星际卫生局审查 ⚠
          </h2>
          <div className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] mb-3 border ${
            auditEvent.severity === 'high'
              ? 'bg-red-950/50 border-red-700/40 text-red-400'
              : auditEvent.severity === 'medium'
              ? 'bg-orange-950/50 border-orange-700/40 text-orange-400'
              : 'bg-yellow-950/50 border-yellow-700/40 text-yellow-400'
          }`}>
            严重等级：{auditEvent.severity === 'high' ? '高危' : auditEvent.severity === 'medium' ? '中度' : '轻微'}
          </div>
          <p className="text-sm text-gray-300 mb-2">
            {auditEvent.description}
          </p>
          <div className="flex flex-col items-center gap-1.5 mt-3 mb-4">
            <div className="flex items-center gap-2 px-4 py-2 rounded-lg"
                 style={{
                   backgroundColor: 'rgba(255, 68, 102, 0.1)',
                   border: '1px solid rgba(255, 68, 102, 0.25)',
                 }}>
              <Coins className="w-4 h-4 text-red-400" />
              <span className="text-red-400 font-display text-base">-{auditEvent.coinsLost} ⬡</span>
              <span className="text-[10px] text-red-500">罚款</span>
            </div>
            {auditEvent.stocksConfiscated.length > 0 && (
              <div className="flex items-center gap-2 px-4 py-2 rounded-lg"
                   style={{
                     backgroundColor: 'rgba(255, 102, 51, 0.1)',
                     border: '1px solid rgba(255, 102, 51, 0.25)',
                   }}>
                <Ban className="w-4 h-4 text-orange-400" />
                <span className="text-orange-400 text-xs">黑市药品已被全部没收！</span>
              </div>
            )}
            <div className="text-[10px] text-gray-500 mt-1">
              审查类型：{auditEvent.type} · 建议后续减少黑市交易频率
            </div>
          </div>
          <p className="text-[10px] text-gray-600 animate-pulse">点击任意处继续</p>
        </div>
      </div>
    </div>
  )
}

function AuditAnimation({ type, severity }: { type: AuditEvent['type']; severity: AuditEvent['severity'] }) {
  const colors = {
    high: '#ff4466',
    medium: '#ffaa33',
    low: '#ffdd55',
  }[severity]

  return (
    <div className="relative w-48 h-40">
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-32 h-32 rounded-full audit-ping" style={{ backgroundColor: `${colors}20` }} />
      </div>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-24 h-24 rounded-full audit-ping-delayed" style={{ backgroundColor: `${colors}15` }} />
      </div>

      <div className="absolute inset-0 flex items-center justify-center">
        <div className="audit-shake" style={{ filter: `drop-shadow(0 0 16px ${colors}80)` }}>
          {type === '没收' ? (
            <div className="flex flex-col items-center">
              <div className="text-6xl">🚨</div>
              <div className="flex items-center gap-1 mt-1">
                <ShieldAlert className="w-5 h-5" style={{ color: colors }} />
                <Ban className="w-5 h-5 text-orange-500" />
              </div>
            </div>
          ) : type === '罚款' ? (
            <div className="flex flex-col items-center">
              <div className="text-6xl">📋</div>
              <div className="flex items-center gap-1 mt-1">
                <AlertTriangle className="w-5 h-5" style={{ color: colors }} />
                <FileSearch className="w-5 h-5 text-cyan-500" />
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div className="text-6xl">🛡️</div>
              <div className="flex items-center gap-1 mt-1">
                <ShieldAlert className="w-5 h-5" style={{ color: colors }} />
                <Siren className="w-5 h-5 text-red-400" />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="absolute left-2 top-4 audit-scan-left" style={{ color: colors }}>
        <span className="text-3xl">📡</span>
      </div>
      <div className="absolute right-2 bottom-4 audit-scan-right" style={{ color: colors }}>
        <span className="text-3xl">🚀</span>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-0.5 audit-bar overflow-hidden rounded-full"
           style={{ backgroundColor: `${colors}30` }}>
        <div className="h-full w-1/3 audit-bar-inner rounded-full"
             style={{ backgroundColor: colors, boxShadow: `0 0 10px ${colors}` }} />
      </div>
    </div>
  )
}
