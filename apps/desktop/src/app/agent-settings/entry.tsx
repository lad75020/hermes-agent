import { Suspense, useRef, useState } from 'react'
import { Navigate, useLocation } from 'react-router'

import { pluginSettingsRouteFrom } from '@/contrib/settings-pages'
import { lazyView } from '@/lib/lazy-view'
import { usePortalShell } from '@/store/shell-variant'

import { PageFrameFallback } from '../overlays/page-frame-fallback'
import { PROFILES_ROUTE } from '../routes'
import { SettingsView as ClassicSettingsView } from '../settings'
import { type ConfigSettingsDraft, ConfigSettingsDraftContext } from '../settings/config-draft'
import type { SettingsPageProps } from '../settings/types'

import { agentRouteOwner } from './overview-queries'
import { AgentInstructionsDraftContext, EMPTY_AGENT_INSTRUCTIONS_DRAFT } from './settings-general'

const AgentSettingsView = lazyView(async () => (await import('./index')).AgentSettingsView)

/** The rail warms this chunk too, so an agent page paints without a second Suspense wait. */
export const preloadAgentSettingsView = AgentSettingsView.preload

/** An explicit agent route opens the Portal's owner-pinned page. In Classic,
 *  agent-only tabs and pinned plugin details redirect to Profiles. */
export function SettingsView(props: SettingsPageProps) {
  const redesigned = usePortalShell()
  const { search } = useLocation()
  const params = new URLSearchParams(search)
  const profile = params.get('agentProfile')
  const connectionId = params.get('connection') || undefined
  const tab = params.get('tab') ?? ''

  // Classic has no owner-pinned editor for these routes. Falling through to
  // global Settings would resolve the link against the ambient profile.
  if (!redesigned && profile && (tab.startsWith('agent:') || (tab === 'plugins' && pluginSettingsRouteFrom(params)))) {
    return <Navigate replace to={PROFILES_ROUTE} />
  }

  if (!profile || !redesigned) {
    return <ClassicSettingsView {...props} />
  }

  return (
    <AgentSettingsRoute
      {...props}
      connectionId={connectionId}
      key={JSON.stringify([connectionId, profile])}
      profile={profile}
    />
  )
}

interface AgentSettingsRouteProps extends SettingsPageProps {
  connectionId?: string
  profile: string
}

function AgentSettingsRoute({ connectionId, profile, ...props }: AgentSettingsRouteProps) {
  // Pin the ambient owner on entry, not again when a gateway or presentation changes.
  const [owner] = useState(() => agentRouteOwner(connectionId, profile))

  const configDraft = useRef<ConfigSettingsDraft | null>(null)
  const instructionsDraft = useState(EMPTY_AGENT_INSTRUCTIONS_DRAFT)

  return (
    <ConfigSettingsDraftContext.Provider value={configDraft}>
      <AgentInstructionsDraftContext.Provider value={instructionsDraft}>
        <Suspense fallback={<PageFrameFallback frame="agent" onClose={props.onClose} />}>
          <AgentSettingsView {...props} owner={owner} />
        </Suspense>
      </AgentInstructionsDraftContext.Provider>
    </ConfigSettingsDraftContext.Provider>
  )
}
