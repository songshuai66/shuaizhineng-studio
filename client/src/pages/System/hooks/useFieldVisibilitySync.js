import request from '../../../utils/request';
import { FIELD_VISIBILITY_KEYS } from '../constants/permissionTree';

export default function useFieldVisibilitySync() {
  const syncFieldVisibility = async (roleName, oldRoleName, fieldVisibility, fieldPermissions) => {
    for (const fk of FIELD_VISIBILITY_KEYS) {
      const wasVisible = fieldVisibility[fk.key];
      const isVisible = oldRoleName
        ? (() => { const allowed = fieldPermissions[fk.key] || []; return allowed.length === 0 || allowed.includes(oldRoleName); })()
        : true;
      if (isVisible === wasVisible) continue;

      let currentRoles = fieldPermissions[fk.key] || [];
      if (oldRoleName && oldRoleName !== roleName) {
        currentRoles = currentRoles.filter(r => r !== oldRoleName);
      }
      if (wasVisible) {
        if (!currentRoles.includes(roleName)) currentRoles = [...currentRoles, roleName];
      } else {
        currentRoles = currentRoles.filter(r => r !== roleName);
      }
      await request.put('/field-permissions', { field_key: fk.key, roles: currentRoles });
    }
  };

  return { syncFieldVisibility };
}
