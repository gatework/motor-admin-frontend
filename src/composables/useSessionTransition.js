import { accessControlCoordinator } from '@/services/accessControlCoordinator'

export function useSessionTransition() {
  return {
    afterTokenSwitch: (result, options) => accessControlCoordinator.afterTokenSwitch(result, options),
    endSession: (target) => accessControlCoordinator.endSession(target)
  }
}
